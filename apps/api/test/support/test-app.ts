import { Server } from 'node:http';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '@app/app.module';
import { configureApp } from '@app/app.setup';
import type { AppConfig } from '@config/app-config';

export const TEST_CONFIG: AppConfig = {
  port: 0,
  logLevel: 'silent',
  corsOrigins: ['http://localhost:5173'],
  fees: { baseFeeInCents: 500_000, deliveryFeeInCents: 800_000 },
  dynamo: { region: 'us-east-1', endpoint: 'http://localhost:8000', tablePrefix: 'test' },
  paymentGateway: {
    baseUrl: 'https://gateway.test/v1',
    publicKey: 'pub_test_x',
    privateKey: 'prv_test_x',
    integritySecret: 'test_integrity_x',
    eventsSecret: 'test_events_x',
    timeoutMs: 1000,
  },
};

/** Boots the real Nest application with the given ports replaced by test doubles. */
export const createTestApp = async (
  overrides: [token: symbol, value: unknown][],
  config: AppConfig = TEST_CONFIG,
): Promise<INestApplication> => {
  let builder = Test.createTestingModule({ imports: [AppModule.forRoot(config)] });
  for (const [token, value] of overrides) {
    builder = builder.overrideProvider(token).useValue(value);
  }
  const moduleRef = await builder.compile();
  const app = configureApp(moduleRef.createNestApplication());
  await app.init();
  return app;
};

/** Nest types its HTTP server as `any`; narrow it before handing it to supertest. */
const isHttpServer = (value: unknown): value is Server => value instanceof Server;

export const httpServerOf = (app: INestApplication): Server => {
  const server: unknown = app.getHttpServer();
  if (!isHttpServer(server)) throw new Error('The Nest application has no HTTP server');
  return server;
};
