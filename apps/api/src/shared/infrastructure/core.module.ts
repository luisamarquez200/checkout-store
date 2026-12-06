import { type DynamicModule, Global, Module } from '@nestjs/common';
import { APP_CONFIG, type AppConfig } from '@config/app-config';
import { createDynamoDocumentClient } from '@shared/infrastructure/dynamodb/dynamodb.client';
import { buildTableNames } from '@shared/infrastructure/dynamodb/tables';
import { systemClock } from './system-clock.adapter';
import { uuidGenerator } from './uuid-generator.adapter';
import { CLOCK, DYNAMODB_CLIENT, ID_GENERATOR, TABLE_NAMES } from './tokens';

@Global()
@Module({})
export class CoreModule {
  static forRoot(config: AppConfig): DynamicModule {
    const providers = [
      { provide: APP_CONFIG, useValue: config },
      { provide: DYNAMODB_CLIENT, useFactory: () => createDynamoDocumentClient(config.dynamo) },
      { provide: TABLE_NAMES, useValue: buildTableNames(config.dynamo.tablePrefix) },
      { provide: CLOCK, useValue: systemClock },
      { provide: ID_GENERATOR, useValue: uuidGenerator },
    ];
    return { module: CoreModule, providers, exports: providers.map(({ provide }) => provide) };
  }
}
