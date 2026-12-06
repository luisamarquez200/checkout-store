import type { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { Module } from '@nestjs/common';
import type { TableNames } from '@shared/infrastructure/dynamodb/tables';
import { DYNAMODB_CLIENT, TABLE_NAMES } from '@shared/infrastructure/tokens';
import { GetDeliveryUseCase } from '@modules/deliveries/application/get-delivery.use-case';
import { DELIVERY_REPOSITORY } from './deliveries.tokens';
import type { DeliveryRepositoryPort } from '@modules/deliveries/domain/delivery-repository.port';
import { DeliveriesController } from '@modules/deliveries/infrastructure/http/deliveries.controller';
import { DynamoDeliveryRepository } from '@modules/deliveries/infrastructure/persistence/dynamo-delivery.repository';

@Module({
  controllers: [DeliveriesController],
  providers: [
    {
      provide: DELIVERY_REPOSITORY,
      useFactory: (client: DynamoDBDocumentClient, tables: TableNames) =>
        new DynamoDeliveryRepository(client, tables.deliveries),
      inject: [DYNAMODB_CLIENT, TABLE_NAMES],
    },
    {
      provide: GetDeliveryUseCase,
      useFactory: (deliveries: DeliveryRepositoryPort) => new GetDeliveryUseCase(deliveries),
      inject: [DELIVERY_REPOSITORY],
    },
  ],
})
export class DeliveriesModule {}
