import { CreateTableCommand, DeleteTableCommand } from '@aws-sdk/client-dynamodb';
import { GetCommand, PutCommand } from '@aws-sdk/lib-dynamodb';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { z } from 'zod';
import { AppModule } from '@app/app.module';
import { configureApp } from '@app/app.setup';
import type { AppConfig } from '@config/app-config';
import type { Product } from '@modules/products';
import { productItemMapper } from '@modules/products/infrastructure/persistence/product-item.mapper';
import { createDynamoDocumentClient } from '@shared/infrastructure/dynamodb/dynamodb.client';
import { buildTableDefinitions, buildTableNames } from '@shared/infrastructure/dynamodb/tables';
import { loadIntegrationConfig } from './integration-config';

export interface IntegrationApp {
  app: INestApplication;
  config: AppConfig;
  putProduct(product: Product): Promise<void>;
  stockOf(productId: string): Promise<number>;
  close(): Promise<void>;
}

const stockItemSchema = z.object({ stock: z.number() });

/** Boots the real application on fresh DynamoDB local tables; `close` drops them. */
export const startIntegrationApp = async (): Promise<IntegrationApp> => {
  const config = loadIntegrationConfig();
  const client = createDynamoDocumentClient(config.dynamo);
  const tables = buildTableNames(config.dynamo.tablePrefix);
  const definitions = buildTableDefinitions(tables);
  for (const definition of definitions) {
    await client.send(new CreateTableCommand(definition));
  }

  const moduleRef = await Test.createTestingModule({
    imports: [AppModule.forRoot(config)],
  }).compile();
  const app = configureApp(moduleRef.createNestApplication());
  await app.init();

  return {
    app,
    config,
    putProduct: async (product) => {
      await client.send(
        new PutCommand({ TableName: tables.products, Item: productItemMapper.toItem(product) }),
      );
    },
    stockOf: async (productId) => {
      const { Item } = await client.send(
        new GetCommand({ TableName: tables.products, Key: { id: productId } }),
      );
      return stockItemSchema.parse(Item).stock;
    },
    close: async () => {
      await app.close();
      for (const { TableName } of definitions) {
        await client.send(new DeleteTableCommand({ TableName }));
      }
      client.destroy();
    },
  };
};
