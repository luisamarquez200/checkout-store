import { TransactionCanceledException } from '@aws-sdk/client-dynamodb';
import { TransactWriteCommand } from '@aws-sdk/lib-dynamodb';
import { deliveryItemMapper } from '@modules/deliveries/infrastructure/persistence/delivery-item.mapper';
import { infrastructureError, outOfStock } from '@shared/domain-error';
import { err, ok } from '@shared/result';
import { aDelivery, DELIVERY_ID } from '@test/builders/delivery.builder';
import { PRODUCT_ID } from '@test/builders/product.builder';
import { aTransaction } from '@test/builders/transaction.builder';
import { setupDynamoMock } from '@test/support/dynamodb-mock';
import { DynamoOrderFulfillmentAdapter } from './dynamo-order-fulfillment.adapter';
import { transactionItemMapper } from './transaction-item.mapper';

const cancelled = (codes: string[]) =>
  new TransactionCanceledException({
    message: 'cancelled',
    $metadata: {},
    CancellationReasons: codes.map((Code) => ({ Code })),
  });

describe('DynamoOrderFulfillmentAdapter', () => {
  const { dynamo, client } = setupDynamoMock();
  const adapter = new DynamoOrderFulfillmentAdapter(client, {
    products: 'products',
    deliveries: 'deliveries',
    transactions: 'transactions',
  });
  const transaction = aTransaction().withQuantity(2).fulfilled(DELIVERY_ID).build();
  const delivery = aDelivery().build();

  beforeEach(() => dynamo.reset());

  it('decrements stock, stores the delivery and the transaction in one write', async () => {
    dynamo.on(TransactWriteCommand).resolves({});

    await expect(adapter.fulfill({ transaction, delivery })).resolves.toEqual(ok(transaction));
    const items = dynamo.commandCalls(TransactWriteCommand)[0]?.args[0].input.TransactItems;
    expect(items?.slice(0, 2)).toEqual([
      {
        Update: {
          TableName: 'products',
          Key: { id: PRODUCT_ID },
          UpdateExpression: 'SET stock = stock - :quantity',
          ConditionExpression: 'attribute_exists(id) AND stock >= :quantity',
          ExpressionAttributeValues: { ':quantity': 2 },
        },
      },
      {
        Put: {
          TableName: 'deliveries',
          Item: deliveryItemMapper.toItem(delivery),
          ConditionExpression: 'attribute_not_exists(id)',
        },
      },
    ]);
    expect(items?.[2]?.Put).toMatchObject({
      TableName: 'transactions',
      Item: transactionItemMapper.toItem(transaction),
      ExpressionAttributeValues: { ':status': 'APPROVED' },
    });
  });

  it('returns OUT_OF_STOCK when the stock condition fails', async () => {
    dynamo.on(TransactWriteCommand).rejects(cancelled(['ConditionalCheckFailed', 'None', 'None']));

    await expect(adapter.fulfill({ transaction, delivery })).resolves.toEqual(
      err(outOfStock(PRODUCT_ID)),
    );
  });

  it.each([
    ['another condition fails', cancelled(['None', 'None', 'ConditionalCheckFailed'])],
    ['the write fails', new Error('network')],
  ])('returns an infrastructure error when %s', async (_case, error) => {
    dynamo.on(TransactWriteCommand).rejects(error);

    await expect(adapter.fulfill({ transaction, delivery })).resolves.toEqual(
      err(infrastructureError('Persistence operation orders.fulfill failed')),
    );
  });
});
