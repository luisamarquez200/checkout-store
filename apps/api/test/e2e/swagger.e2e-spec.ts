import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { z } from 'zod';
import { createTestApp, httpServerOf } from '@test/support/test-app';

describe('Swagger (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp([]);
  });

  afterAll(async () => {
    await app.close();
  });

  it('serves the UI at /api/docs', async () => {
    const response = await request(httpServerOf(app)).get('/api/docs/');

    expect(response.status).toBe(200);
    expect(response.text).toContain('swagger-ui');
  });

  it('documents every endpoint', async () => {
    const response = await request(httpServerOf(app)).get('/api/docs/json');

    const { paths } = z.object({ paths: z.record(z.string(), z.unknown()) }).parse(response.body);

    expect(Object.keys(paths)).toEqual(
      expect.arrayContaining([
        '/api/v1/products',
        '/api/v1/products/{id}',
        '/api/v1/transactions',
        '/api/v1/transactions/{id}',
        '/api/v1/customers/{id}',
        '/api/v1/deliveries/{id}',
        '/api/v1/payments/acceptance-tokens',
        '/api/v1/webhooks/payments',
      ]),
    );
  });
});
