import {
  type DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
} from '@aws-sdk/lib-dynamodb';
import type { InfrastructureError } from '../../../../shared/domain-error';
import { dynamoCall } from '../../../../shared/infrastructure/dynamodb/dynamo-call';
import { CUSTOMERS_BY_EMAIL_INDEX } from '../../../../shared/infrastructure/dynamodb/tables';
import { ok, type Result } from '../../../../shared/result';
import type { Customer } from '../../domain/customer';
import type { CustomerRepositoryPort } from '../../domain/customer-repository.port';

export class DynamoCustomerRepository implements CustomerRepositoryPort {
  constructor(
    private readonly client: DynamoDBDocumentClient,
    private readonly tableName: string,
  ) {}

  findById(id: string): Promise<Result<Customer | null, InfrastructureError>> {
    return dynamoCall('customers.findById', async () => {
      const { Item } = await this.client.send(
        new GetCommand({ TableName: this.tableName, Key: { id } }),
      );
      return ok((Item as Customer | undefined) ?? null);
    });
  }

  findByEmail(email: string): Promise<Result<Customer | null, InfrastructureError>> {
    return dynamoCall('customers.findByEmail', async () => {
      const { Items } = await this.client.send(
        new QueryCommand({
          TableName: this.tableName,
          IndexName: CUSTOMERS_BY_EMAIL_INDEX,
          KeyConditionExpression: 'email = :email',
          ExpressionAttributeValues: { ':email': email },
          Limit: 1,
        }),
      );
      return ok((Items?.[0] as Customer | undefined) ?? null);
    });
  }

  save(customer: Customer): Promise<Result<Customer, InfrastructureError>> {
    return dynamoCall('customers.save', async () => {
      await this.client.send(new PutCommand({ TableName: this.tableName, Item: customer }));
      return ok(customer);
    });
  }
}
