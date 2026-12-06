import { type DynamoDBDocumentClient, GetCommand } from '@aws-sdk/lib-dynamodb';
import type { InfrastructureError } from '../../../../shared/domain-error';
import { dynamoCall } from '../../../../shared/infrastructure/dynamodb/dynamo-call';
import { ok, type Result } from '../../../../shared/result';
import type { Delivery } from '../../domain/delivery';
import type { DeliveryRepositoryPort } from '../../domain/delivery-repository.port';

export class DynamoDeliveryRepository implements DeliveryRepositoryPort {
  constructor(
    private readonly client: DynamoDBDocumentClient,
    private readonly tableName: string,
  ) {}

  findById(id: string): Promise<Result<Delivery | null, InfrastructureError>> {
    return dynamoCall('deliveries.findById', async () => {
      const { Item } = await this.client.send(
        new GetCommand({ TableName: this.tableName, Key: { id } }),
      );
      return ok((Item as Delivery | undefined) ?? null);
    });
  }
}
