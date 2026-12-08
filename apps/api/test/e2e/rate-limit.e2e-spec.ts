import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { CREATE_TRANSACTION_LIMIT } from '@modules/transactions/infrastructure/http/transactions.controller';
import { createTestApp, httpServerOf } from '@test/support/test-app';

describe('POST /api/v1/transactions rate limit (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp([]);
  });

  afterAll(async () => {
    await app.close();
  });

  it(`answers 429 after ${CREATE_TRANSACTION_LIMIT.limit} requests per minute`, async () => {
    const send = () => request(httpServerOf(app)).post('/api/v1/transactions').send({});

    for (let attempt = 0; attempt < CREATE_TRANSACTION_LIMIT.limit; attempt += 1) {
      expect((await send()).status).toBe(400);
    }
    const blocked = await send();

    expect(blocked.status).toBe(429);
    expect(blocked.body).toMatchObject({ statusCode: 429, error: 'Too Many Requests' });
  });
});
