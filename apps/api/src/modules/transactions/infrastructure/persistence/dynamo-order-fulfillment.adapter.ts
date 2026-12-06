import { TransactionCanceledException } from '@aws-sdk/client-dynamodb';
import { type DynamoDBDocumentClient, TransactWriteCommand } from '@aws-sdk/lib-dynamodb';
import { deliveryItemMapper } from '@modules/deliveries/infrastructure/persistence/delivery-item.mapper';
import type {
  Fulfillment,
  OrderFulfillmentPort,
} from '@modules/transactions/domain/order-fulfillment.port';
import type { Transaction } from '@modules/transactions/domain/transaction.entity';
import { AWAITING_FULFILLMENT_STATE } from '@modules/transactions/domain/transaction-repository.port';
import { type InfrastructureError, type OutOfStockError, outOfStock } from '@shared/domain-error';
import { toInfrastructureError } from '@shared/infrastructure/dynamodb/dynamo-call';
import type { TableNames } from '@shared/infrastructure/dynamodb/tables';
import { err, ok, type Result } from '@shared/result';
import { expectedStateCondition } from './expected-state.condition';
import { transactionItemMapper } from './transaction-item.mapper';

const CONDITIONAL_CHECK_FAILED = 'ConditionalCheckFailed';
const STOCK_ITEM_INDEX = 0;

const isStockConditionFailure = (error: unknown): boolean =>
  error instanceof TransactionCanceledException &&
  error.CancellationReasons?.at(STOCK_ITEM_INDEX)?.Code === CONDITIONAL_CHECK_FAILED;

export class DynamoOrderFulfillmentAdapter implements OrderFulfillmentPort {
  constructor(
    private readonly client: DynamoDBDocumentClient,
    private readonly tables: Pick<TableNames, 'products' | 'transactions' | 'deliveries'>,
  ) {}

  async fulfill({
    transaction,
    delivery,
  }: Fulfillment): Promise<Result<Transaction, OutOfStockError | InfrastructureError>> {
    const awaitingFulfillment = expectedStateCondition(AWAITING_FULFILLMENT_STATE);
    try {
      await this.client.send(
        new TransactWriteCommand({
          TransactItems: [
            {
              Update: {
                TableName: this.tables.products,
                Key: { id: transaction.productId },
                UpdateExpression: 'SET stock = stock - :quantity',
                ConditionExpression: 'attribute_exists(id) AND stock >= :quantity',
                ExpressionAttributeValues: { ':quantity': transaction.quantity.value },
              },
            },
            {
              Put: {
                TableName: this.tables.deliveries,
                Item: deliveryItemMapper.toItem(delivery),
                ConditionExpression: 'attribute_not_exists(id)',
              },
            },
            {
              Put: {
                TableName: this.tables.transactions,
                Item: transactionItemMapper.toItem(transaction),
                ConditionExpression: awaitingFulfillment.expression,
                ExpressionAttributeNames: awaitingFulfillment.names,
                ExpressionAttributeValues: awaitingFulfillment.values,
              },
            },
          ],
        }),
      );
      return ok(transaction);
    } catch (error: unknown) {
      if (isStockConditionFailure(error)) return err(outOfStock(transaction.productId));
      return err(toInfrastructureError('orders.fulfill', error));
    }
  }
}
