import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp, httpServerOf } from '@test/support/test-app';

describe('health and unknown routes (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp([]);
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/v1/health returns ok status', async () => {
    const response = await request(httpServerOf(app)).get('/api/v1/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('answers unknown routes with the uniform error shape', async () => {
    const response = await request(httpServerOf(app)).get('/api/v1/nope');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      statusCode: 404,
      error: 'Not Found',
      message: 'Cannot GET /api/v1/nope',
    });
  });
});
