import { TransactionCanceledException } from '@aws-sdk/client-dynamodb';
import { TransactWriteCommand } from '@aws-sdk/lib-dynamodb';
import { buildDelivery } from '../../../../../test/fixtures/deliveries';
import { setupDynamoMock } from '../../../../../test/fixtures/dynamodb';
import { buildTransaction } from '../../../../../test/fixtures/transactions';
import { infrastructureError, outOfStock } from '../../../../shared/domain-error';
import { err, ok } from '../../../../shared/result';
import { DynamoOrderFulfillment } from './dynamo-order-fulfillment';

const cancelled = (codes: string[]) =>
  new TransactionCanceledException({
    message: 'cancelled',
    $metadata: {},
    CancellationReasons: codes.map((Code) => ({ Code })),
  });

describe('DynamoOrderFulfillment', () => {
  const { dynamo, client } = setupDynamoMock();
  const fulfillment = new DynamoOrderFulfillment(client, {
    products: 'products',
    transactions: 'transactions',
    deliveries: 'deliveries',
  });
  const delivery = buildDelivery({ quantity: 2 });
  const transaction = buildTransaction({
    status: 'APPROVED',
    quantity: 2,
    fulfillmentStatus: 'FULFILLED',
    deliveryId: delivery.id,
    updatedAt: '2026-03-01T12:00:00.000Z',
  });

  beforeEach(() => dynamo.reset());

  it('decrements stock, stores the delivery and marks the transaction in one write', async () => {
    dynamo.on(TransactWriteCommand).resolves({});

    await expect(fulfillment.fulfill({ transaction, delivery })).resolves.toEqual(ok(transaction));

    const [stock, deliveryPut, transactionUpdate] =
      dynamo.commandCalls(TransactWriteCommand)[0]?.args[0].input.TransactItems ?? [];
    expect(stock?.Update).toMatchObject({
      TableName: 'products',
      Key: { id: 'product-1' },
      ConditionExpression: 'attribute_exists(id) AND stock >= :quantity',
      ExpressionAttributeValues: { ':quantity': 2 },
    });
    expect(deliveryPut?.Put).toMatchObject({ TableName: 'deliveries', Item: delivery });
    expect(transactionUpdate?.Update).toMatchObject({
      TableName: 'transactions',
      Key: { id: transaction.id },
      ExpressionAttributeValues: { ':deliveryId': delivery.id, ':fulfilled': 'FULFILLED' },
    });
  });

  it('returns OUT_OF_STOCK when the stock condition fails', async () => {
    dynamo.on(TransactWriteCommand).rejects(cancelled(['ConditionalCheckFailed', 'None', 'None']));

    await expect(fulfillment.fulfill({ transaction, delivery })).resolves.toEqual(
      err(outOfStock('product-1')),
    );
  });

  it.each([
    ['another condition fails', cancelled(['None', 'None', 'ConditionalCheckFailed'])],
    ['the write fails unexpectedly', new Error('network')],
  ])('returns an infrastructure error when %s', async (_case, error) => {
    dynamo.on(TransactWriteCommand).rejects(error);

    await expect(fulfillment.fulfill({ transaction, delivery })).resolves.toEqual(
      err(infrastructureError('Persistence operation orders.fulfill failed')),
    );
  });
});
