import type { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import type { Delivery } from '@modules/deliveries/domain/delivery.entity';
import type { DeliveryRepositoryPort } from '@modules/deliveries/domain/delivery-repository.port';
import type { InfrastructureError } from '@shared/domain-error';
import { DynamoRepository } from '@shared/infrastructure/dynamodb/dynamo.repository';
import type { Result } from '@shared/result';
import { deliveryItemMapper } from './delivery-item.mapper';

export class DynamoDeliveryRepository
  extends DynamoRepository<Delivery>
  implements DeliveryRepositoryPort
{
  constructor(client: DynamoDBDocumentClient, tableName: string) {
    super(client, tableName, deliveryItemMapper);
  }

  findById(id: string): Promise<Result<Delivery | null, InfrastructureError>> {
    return this.getById(id);
  }
}
