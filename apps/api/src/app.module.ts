import { type DynamicModule, Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import type { AppConfig } from './config/app-config';
import { HealthController } from './health/health.controller';
import { CustomersModule } from './modules/customers/customers.module';
import { DeliveriesModule } from './modules/deliveries/deliveries.module';
import { ProductsModule } from './modules/products/products.module';
import { TransactionsModule } from './modules/transactions/transactions.module';
import { CoreModule } from './shared/infrastructure/core.module';
import { createLoggerModule } from './shared/infrastructure/logging/logger.module';

@Module({})
export class AppModule {
  static forRoot(config: AppConfig): DynamicModule {
    return {
      module: AppModule,
      imports: [
        CoreModule.forRoot(config),
        createLoggerModule(config.logLevel),
        ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 100 }]),
        ProductsModule,
        CustomersModule,
        DeliveriesModule,
        TransactionsModule,
      ],
      controllers: [HealthController],
    };
  }
}
