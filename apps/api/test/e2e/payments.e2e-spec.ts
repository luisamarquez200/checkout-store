import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PAYMENT_GATEWAY } from '@modules/transactions/transactions.tokens';
import { PaymentGatewayErrorKind } from '@shared/domain-error';
import { ACCEPTANCE_TOKENS, FakePaymentGateway } from '@test/fakes/fake-payment-gateway';
import { createTestApp, httpServerOf } from '@test/support/test-app';

describe('payments (e2e)', () => {
  let app: INestApplication;
  let gateway: FakePaymentGateway;

  beforeEach(async () => {
    gateway = new FakePaymentGateway();
    app = await createTestApp([[PAYMENT_GATEWAY, gateway]]);
  });

  afterEach(async () => {
    await app.close();
  });

  const get = () => request(httpServerOf(app)).get('/api/v1/payments/acceptance-tokens');

  it('relays the presigned contracts without caching them', async () => {
    const response = await get();

    expect(response.status).toBe(200);
    expect(response.body).toEqual(ACCEPTANCE_TOKENS);
    expect(response.headers['cache-control']).toBe('no-store');
  });

  it('answers 502 without provider details when the gateway fails', async () => {
    gateway.failWith(PaymentGatewayErrorKind.UNAVAILABLE, 'The payment gateway is not available');

    const response = await get();

    expect(response.status).toBe(502);
    expect(response.body).toEqual({
      statusCode: 502,
      error: 'Bad Gateway',
      message: 'The payment gateway is not available',
    });
  });
});
