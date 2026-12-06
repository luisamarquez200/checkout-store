import {
  type DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
  UpdateCommand,
} from '@aws-sdk/lib-dynamodb';
import {
  type InfrastructureError,
  type NotFoundError,
  notFound,
} from '../../../../shared/domain-error';
import {
  dynamoCall,
  isConditionalCheckFailure,
  toInfrastructureError,
} from '../../../../shared/infrastructure/dynamodb/dynamo-call';
import { TRANSACTIONS_BY_REFERENCE_INDEX } from '../../../../shared/infrastructure/dynamodb/tables';
import { err, ok, type Result } from '../../../../shared/result';
import type { Transaction } from '../../domain/transaction';
import type {
  FinalStatusChange,
  FinalizeOutcome,
  TransactionRepositoryPort,
} from '../../domain/transaction-repository.port';

type ConditionalUpdate = Omit<
  ConstructorParameters<typeof UpdateCommand>[0],
  'TableName' | 'Key' | 'ReturnValues'
>;

type ConditionalOutcome = { applied: true; transaction: Transaction } | { applied: false };

const buildSetExpression = (values: Record<string, unknown>) => {
  const entries = Object.entries(values).filter(([, value]) => value !== undefined);
  return {
    UpdateExpression: `SET ${entries.map(([key]) => `#${key} = :${key}`).join(', ')}`,
    ExpressionAttributeNames: Object.fromEntries(entries.map(([key]) => [`#${key}`, key])),
    ExpressionAttributeValues: Object.fromEntries(
      entries.map(([key, value]) => [`:${key}`, value]),
    ),
  };
};

export class DynamoTransactionRepository implements TransactionRepositoryPort {
  constructor(
    private readonly client: DynamoDBDocumentClient,
    private readonly tableName: string,
  ) {}

  create(transaction: Transaction): Promise<Result<Transaction, InfrastructureError>> {
    return dynamoCall('transactions.create', async () => {
      await this.client.send(
        new PutCommand({
          TableName: this.tableName,
          Item: transaction,
          ConditionExpression: 'attribute_not_exists(id)',
        }),
      );
      return ok(transaction);
    });
  }

  findById(id: string): Promise<Result<Transaction | null, InfrastructureError>> {
    return dynamoCall('transactions.findById', async () => {
      const { Item } = await this.client.send(
        new GetCommand({ TableName: this.tableName, Key: { id }, ConsistentRead: true }),
      );
      return ok((Item as Transaction | undefined) ?? null);
    });
  }

  findByReference(reference: string): Promise<Result<Transaction | null, InfrastructureError>> {
    return dynamoCall('transactions.findByReference', async () => {
      const { Items } = await this.client.send(
        new QueryCommand({
          TableName: this.tableName,
          IndexName: TRANSACTIONS_BY_REFERENCE_INDEX,
          KeyConditionExpression: 'reference = :reference',
          ExpressionAttributeValues: { ':reference': reference },
          Limit: 1,
        }),
      );
      return ok((Items?.[0] as Transaction | undefined) ?? null);
    });
  }

  async attachExternalId(
    id: string,
    externalId: string,
    updatedAt: string,
  ): Promise<Result<Transaction, NotFoundError | InfrastructureError>> {
    const outcome = await this.updateIfPending(id, buildSetExpression({ externalId, updatedAt }));
    if (!outcome.ok) return outcome;
    return outcome.value.applied ? ok(outcome.value.transaction) : this.findExisting(id);
  }

  async finalizeIfPending(
    id: string,
    change: FinalStatusChange,
  ): Promise<Result<FinalizeOutcome, NotFoundError | InfrastructureError>> {
    const outcome = await this.updateIfPending(id, buildSetExpression({ ...change }));
    if (!outcome.ok) return outcome;
    if (outcome.value.applied) {
      return ok({ transitioned: true, transaction: outcome.value.transaction });
    }

    const current = await this.findExisting(id);
    if (!current.ok) return current;
    return ok({ transitioned: false, transaction: current.value });
  }

  async markOutOfStock(
    id: string,
    updatedAt: string,
  ): Promise<Result<Transaction, NotFoundError | InfrastructureError>> {
    const set = buildSetExpression({ fulfillmentStatus: 'OUT_OF_STOCK', updatedAt });
    const outcome = await this.conditionalUpdate(id, {
      ...set,
      ConditionExpression: '#status = :approved AND attribute_not_exists(#fulfillmentStatus)',
      ExpressionAttributeNames: { ...set.ExpressionAttributeNames, '#status': 'status' },
      ExpressionAttributeValues: { ...set.ExpressionAttributeValues, ':approved': 'APPROVED' },
    });
    if (!outcome.ok) return outcome;
    return outcome.value.applied ? ok(outcome.value.transaction) : this.findExisting(id);
  }

  private updateIfPending(
    id: string,
    set: ReturnType<typeof buildSetExpression>,
  ): Promise<Result<ConditionalOutcome, InfrastructureError>> {
    return this.conditionalUpdate(id, {
      ...set,
      ConditionExpression: '#status = :pending',
      ExpressionAttributeNames: { ...set.ExpressionAttributeNames, '#status': 'status' },
      ExpressionAttributeValues: { ...set.ExpressionAttributeValues, ':pending': 'PENDING' },
    });
  }

  private async conditionalUpdate(
    id: string,
    update: ConditionalUpdate,
  ): Promise<Result<ConditionalOutcome, InfrastructureError>> {
    try {
      const { Attributes } = await this.client.send(
        new UpdateCommand({
          TableName: this.tableName,
          Key: { id },
          ReturnValues: 'ALL_NEW',
          ...update,
        }),
      );
      return ok({ applied: true, transaction: Attributes as Transaction });
    } catch (error) {
      if (isConditionalCheckFailure(error)) return ok({ applied: false });
      return err(toInfrastructureError('transactions.update', error));
    }
  }

  private async findExisting(
    id: string,
  ): Promise<Result<Transaction, NotFoundError | InfrastructureError>> {
    const found = await this.findById(id);
    if (!found.ok) return found;
    return found.value ? ok(found.value) : err(notFound('Transaction', id));
  }
}
