import type { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { Module } from '@nestjs/common';
import type { TableNames } from '../../shared/infrastructure/dynamodb/tables';
import { DYNAMODB_CLIENT, TABLE_NAMES } from '../../shared/infrastructure/tokens';
import { GetCustomerUseCase } from './application/get-customer.use-case';
import { CUSTOMER_REPOSITORY } from './customers.tokens';
import type { CustomerRepositoryPort } from './domain/customer-repository.port';
import { CustomersController } from './infrastructure/http/customers.controller';
import { DynamoCustomerRepository } from './infrastructure/persistence/dynamo-customer.repository';

@Module({
  controllers: [CustomersController],
  providers: [
    {
      provide: CUSTOMER_REPOSITORY,
      useFactory: (client: DynamoDBDocumentClient, tables: TableNames) =>
        new DynamoCustomerRepository(client, tables.customers),
      inject: [DYNAMODB_CLIENT, TABLE_NAMES],
    },
    {
      provide: GetCustomerUseCase,
      useFactory: (customers: CustomerRepositoryPort) => new GetCustomerUseCase(customers),
      inject: [CUSTOMER_REPOSITORY],
    },
  ],
  exports: [CUSTOMER_REPOSITORY],
})
export class CustomersModule {}
