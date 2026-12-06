import { TransactionCanceledException } from '@aws-sdk/client-dynamodb';
import { type DynamoDBDocumentClient, TransactWriteCommand } from '@aws-sdk/lib-dynamodb';
import {
  type InfrastructureError,
  type OutOfStockError,
  outOfStock,
} from '../../../../shared/domain-error';
import { toInfrastructureError } from '../../../../shared/infrastructure/dynamodb/dynamo-call';
import type { TableNames } from '../../../../shared/infrastructure/dynamodb/tables';
import { err, ok, type Result } from '../../../../shared/result';
import type { Fulfillment, OrderFulfillmentPort } from '../../domain/order-fulfillment.port';
import type { Transaction } from '../../domain/transaction';

const isStockConditionFailure = (error: unknown): boolean =>
  error instanceof TransactionCanceledException &&
  error.CancellationReasons?.[0]?.Code === 'ConditionalCheckFailed';

export class DynamoOrderFulfillment implements OrderFulfillmentPort {
  constructor(
    private readonly client: DynamoDBDocumentClient,
    private readonly tables: Pick<TableNames, 'products' | 'transactions' | 'deliveries'>,
  ) {}

  async fulfill({
    transaction,
    delivery,
  }: Fulfillment): Promise<Result<Transaction, OutOfStockError | InfrastructureError>> {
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
                ExpressionAttributeValues: { ':quantity': transaction.quantity },
              },
            },
            {
              Put: {
                TableName: this.tables.deliveries,
                Item: delivery,
                ConditionExpression: 'attribute_not_exists(id)',
              },
            },
            {
              Update: {
                TableName: this.tables.transactions,
                Key: { id: transaction.id },
                UpdateExpression:
                  'SET fulfillmentStatus = :fulfilled, deliveryId = :deliveryId, updatedAt = :updatedAt',
                ConditionExpression:
                  '#status = :approved AND attribute_not_exists(fulfillmentStatus)',
                ExpressionAttributeNames: { '#status': 'status' },
                ExpressionAttributeValues: {
                  ':fulfilled': 'FULFILLED',
                  ':deliveryId': delivery.id,
                  ':updatedAt': transaction.updatedAt,
                  ':approved': 'APPROVED',
                },
              },
            },
          ],
        }),
      );
      return ok(transaction);
    } catch (error) {
      if (isStockConditionFailure(error)) return err(outOfStock(transaction.productId));
      return err(toInfrastructureError('orders.fulfill', error));
    }
  }
}
