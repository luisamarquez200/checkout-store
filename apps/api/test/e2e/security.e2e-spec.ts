import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp, httpServerOf, TEST_CONFIG } from '@test/support/test-app';

describe('security headers and CORS (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp([]);
  });

  afterAll(async () => {
    await app.close();
  });

  it('sends hardening headers and hides the framework', async () => {
    const response = await request(httpServerOf(app)).get('/api/v1/health');

    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['strict-transport-security']).toContain('max-age=');
    expect(response.headers['x-frame-options']).toBe('SAMEORIGIN');
    expect(response.headers['x-powered-by']).toBeUndefined();
  });

  it('allows the configured frontend origin', async () => {
    const response = await request(httpServerOf(app))
      .options('/api/v1/transactions')
      .set('Origin', 'http://localhost:5173')
      .set('Access-Control-Request-Method', 'POST');

    expect(response.status).toBe(204);
    expect(response.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    expect(response.headers['access-control-allow-methods']).toBe('GET,POST');
  });

  it('does not allow other origins', async () => {
    const response = await request(httpServerOf(app))
      .get('/api/v1/health')
      .set('Origin', 'https://evil.example.com');

    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('tags every response with a correlation id', async () => {
    const response = await request(httpServerOf(app)).get('/api/v1/health');

    expect(response.headers['x-correlation-id']).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('propagates the correlation id sent by the client', async () => {
    const response = await request(httpServerOf(app))
      .get('/api/v1/health')
      .set('X-Correlation-Id', 'web-1234');

    expect(response.headers['x-correlation-id']).toBe('web-1234');
  });

  it('disables CORS when no origin is configured (web and API share one domain)', async () => {
    const sameOriginApp = await createTestApp([], { ...TEST_CONFIG, corsOrigins: [] });

    const response = await request(httpServerOf(sameOriginApp))
      .options('/api/v1/transactions')
      .set('Origin', 'http://localhost:5173')
      .set('Access-Control-Request-Method', 'POST');
    await sameOriginApp.close();

    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });
});
