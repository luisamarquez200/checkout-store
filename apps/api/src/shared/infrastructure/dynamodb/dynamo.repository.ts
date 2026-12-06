import {
  type DynamoDBDocumentClient,
  GetCommand,
  paginateScan,
  PutCommand,
  QueryCommand,
} from '@aws-sdk/lib-dynamodb';
import type { InfrastructureError } from '@shared/domain-error';
import { err, ok, type Result } from '@shared/result';
import { isConditionalCheckFailure, toInfrastructureError } from './dynamo-call';
import type { Item, ItemMapper } from './item-mapper';

export interface WriteCondition {
  expression: string;
  names?: Record<string, string>;
  values?: Item;
}

export type ConditionalWrite = { written: true } | { written: false };

const toEntities = <TEntity>(
  mapper: ItemMapper<TEntity>,
  items: unknown[],
): Result<TEntity[], InfrastructureError> => {
  const entities: TEntity[] = [];
  for (const item of items) {
    const entity = mapper.fromItem(item);
    if (!entity.ok) return entity;
    entities.push(entity.value);
  }
  return ok(entities);
};

/** Generic get / query / scan / (conditional) put; concrete repositories add table and mapper. */
export abstract class DynamoRepository<TEntity> {
  protected constructor(
    protected readonly client: DynamoDBDocumentClient,
    protected readonly tableName: string,
    protected readonly mapper: ItemMapper<TEntity>,
  ) {}

  protected async getById(
    id: string,
    { consistentRead = false } = {},
  ): Promise<Result<TEntity | null, InfrastructureError>> {
    try {
      const { Item: item } = await this.client.send(
        new GetCommand({ TableName: this.tableName, Key: { id }, ConsistentRead: consistentRead }),
      );
      return item ? this.mapper.fromItem(item) : ok(null);
    } catch (error: unknown) {
      return err(toInfrastructureError(`${this.tableName}.get`, error));
    }
  }

  protected async queryFirst(
    indexName: string,
    attribute: string,
    value: string,
  ): Promise<Result<TEntity | null, InfrastructureError>> {
    try {
      const { Items: items = [] } = await this.client.send(
        new QueryCommand({
          TableName: this.tableName,
          IndexName: indexName,
          KeyConditionExpression: '#key = :value',
          ExpressionAttributeNames: { '#key': attribute },
          ExpressionAttributeValues: { ':value': value },
          Limit: 1,
        }),
      );
      const [first] = items;
      return first ? this.mapper.fromItem(first) : ok(null);
    } catch (error: unknown) {
      return err(toInfrastructureError(`${this.tableName}.query`, error));
    }
  }

  protected async scanAll(): Promise<Result<TEntity[], InfrastructureError>> {
    try {
      const items: unknown[] = [];
      for await (const page of paginateScan(
        { client: this.client },
        { TableName: this.tableName },
      )) {
        items.push(...(page.Items ?? []));
      }
      return toEntities(this.mapper, items);
    } catch (error: unknown) {
      return err(toInfrastructureError(`${this.tableName}.scan`, error));
    }
  }

  protected async put(
    entity: TEntity,
    condition?: WriteCondition,
  ): Promise<Result<ConditionalWrite, InfrastructureError>> {
    try {
      await this.client.send(
        new PutCommand({
          TableName: this.tableName,
          Item: this.mapper.toItem(entity),
          ConditionExpression: condition?.expression,
          ExpressionAttributeNames: condition?.names,
          ExpressionAttributeValues: condition?.values,
        }),
      );
      return ok({ written: true });
    } catch (error: unknown) {
      if (condition && isConditionalCheckFailure(error)) return ok({ written: false });
      return err(toInfrastructureError(`${this.tableName}.put`, error));
    }
  }
}
