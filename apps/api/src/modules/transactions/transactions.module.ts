import type { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { Module } from '@nestjs/common';
import { APP_CONFIG, type AppConfig } from '@config/app-config';
import type { TableNames } from '@shared/infrastructure/dynamodb/tables';
import { CLOCK, DYNAMODB_CLIENT, ID_GENERATOR, TABLE_NAMES } from '@shared/infrastructure/tokens';
import type { Clock } from '@shared/ports/clock.port';
import type { IdGenerator } from '@shared/ports/id-generator.port';
import { CUSTOMER_REPOSITORY, type CustomerRepositoryPort } from '@modules/customers';
import { CustomersModule } from '@modules/customers/customers.module';
import { PRODUCT_REPOSITORY, type ProductRepositoryPort } from '@modules/products';
import { ProductsModule } from '@modules/products/products.module';
import { CreateTransactionUseCase } from '@modules/transactions/application/create-transaction.use-case';
import { GetAcceptanceTokensUseCase } from '@modules/transactions/application/get-acceptance-tokens.use-case';
import { FinalizeTransactionUseCase } from '@modules/transactions/application/finalize-transaction.use-case';
import { GetTransactionStatusUseCase } from '@modules/transactions/application/get-transaction-status.use-case';
import { ProcessPaymentEventUseCase } from '@modules/transactions/application/process-payment-event.use-case';
import type { OrderFulfillmentPort } from '@modules/transactions/domain/order-fulfillment.port';
import type { PaymentGatewayPort } from '@modules/transactions/domain/payment-gateway.port';
import type { ReferenceGenerator } from '@modules/transactions/domain/reference-generator.port';
import type { TransactionRepositoryPort } from '@modules/transactions/domain/transaction-repository.port';
import { PaymentsController } from '@modules/transactions/infrastructure/http/payments.controller';
import { PaymentWebhooksController } from '@modules/transactions/infrastructure/http/payment-webhooks.controller';
import { TransactionsController } from '@modules/transactions/infrastructure/http/transactions.controller';
import { HttpPaymentGatewayAdapter } from '@modules/transactions/infrastructure/payment-gateway/http-payment-gateway.adapter';
import { PaymentEventVerifierAdapter } from '@modules/transactions/infrastructure/payment-gateway/payment-event-verifier.adapter';
import { DynamoOrderFulfillmentAdapter } from '@modules/transactions/infrastructure/persistence/dynamo-order-fulfillment.adapter';
import { DynamoTransactionRepository } from '@modules/transactions/infrastructure/persistence/dynamo-transaction.repository';
import { createReferenceGenerator } from '@modules/transactions/infrastructure/reference/random-reference-generator.adapter';
import {
  ORDER_FULFILLMENT,
  PAYMENT_EVENT_VERIFIER,
  PAYMENT_GATEWAY,
  REFERENCE_GENERATOR,
  TRANSACTION_REPOSITORY,
} from './transactions.tokens';

@Module({
  imports: [ProductsModule, CustomersModule],
  controllers: [TransactionsController, PaymentsController, PaymentWebhooksController],
  providers: [
    {
      provide: TRANSACTION_REPOSITORY,
      useFactory: (client: DynamoDBDocumentClient, tables: TableNames) =>
        new DynamoTransactionRepository(client, tables.transactions),
      inject: [DYNAMODB_CLIENT, TABLE_NAMES],
    },
    {
      provide: ORDER_FULFILLMENT,
      useFactory: (client: DynamoDBDocumentClient, tables: TableNames) =>
        new DynamoOrderFulfillmentAdapter(client, tables),
      inject: [DYNAMODB_CLIENT, TABLE_NAMES],
    },
    {
      provide: PAYMENT_GATEWAY,
      useFactory: (config: AppConfig) => new HttpPaymentGatewayAdapter(config.paymentGateway),
      inject: [APP_CONFIG],
    },
    {
      provide: PAYMENT_EVENT_VERIFIER,
      useFactory: (config: AppConfig) =>
        new PaymentEventVerifierAdapter(config.paymentGateway.eventsSecret),
      inject: [APP_CONFIG],
    },
    {
      provide: REFERENCE_GENERATOR,
      useFactory: (clock: Clock) => createReferenceGenerator(clock),
      inject: [CLOCK],
    },
    {
      provide: FinalizeTransactionUseCase,
      useFactory: (
        transactions: TransactionRepositoryPort,
        fulfillment: OrderFulfillmentPort,
        ids: IdGenerator,
        clock: Clock,
      ) => new FinalizeTransactionUseCase(transactions, fulfillment, ids, clock),
      inject: [TRANSACTION_REPOSITORY, ORDER_FULFILLMENT, ID_GENERATOR, CLOCK],
    },
    {
      provide: CreateTransactionUseCase,
      useFactory: (
        products: ProductRepositoryPort,
        customers: CustomerRepositoryPort,
        transactions: TransactionRepositoryPort,
        paymentGateway: PaymentGatewayPort,
        finalizeTransaction: FinalizeTransactionUseCase,
        ids: IdGenerator,
        references: ReferenceGenerator,
        clock: Clock,
        config: AppConfig,
      ) =>
        new CreateTransactionUseCase({
          products,
          customers,
          transactions,
          paymentGateway,
          finalizeTransaction,
          ids,
          references,
          clock,
          fees: config.fees,
        }),
      inject: [
        PRODUCT_REPOSITORY,
        CUSTOMER_REPOSITORY,
        TRANSACTION_REPOSITORY,
        PAYMENT_GATEWAY,
        FinalizeTransactionUseCase,
        ID_GENERATOR,
        REFERENCE_GENERATOR,
        CLOCK,
        APP_CONFIG,
      ],
    },
    {
      provide: GetTransactionStatusUseCase,
      useFactory: (
        transactions: TransactionRepositoryPort,
        paymentGateway: PaymentGatewayPort,
        finalizeTransaction: FinalizeTransactionUseCase,
      ) => new GetTransactionStatusUseCase(transactions, paymentGateway, finalizeTransaction),
      inject: [TRANSACTION_REPOSITORY, PAYMENT_GATEWAY, FinalizeTransactionUseCase],
    },
    {
      provide: GetAcceptanceTokensUseCase,
      useFactory: (paymentGateway: PaymentGatewayPort) =>
        new GetAcceptanceTokensUseCase(paymentGateway),
      inject: [PAYMENT_GATEWAY],
    },
    {
      provide: ProcessPaymentEventUseCase,
      useFactory: (
        transactions: TransactionRepositoryPort,
        finalizeTransaction: FinalizeTransactionUseCase,
      ) => new ProcessPaymentEventUseCase(transactions, finalizeTransaction),
      inject: [TRANSACTION_REPOSITORY, FinalizeTransactionUseCase],
    },
  ],
})
export class TransactionsModule {}
