import { err } from '../shared/result';
import { loadConfig } from './app-config';

const validEnv = {
  CORS_ORIGIN: 'http://localhost:5173, https://shop.example.com',
  AWS_REGION: 'us-east-1',
  DYNAMODB_TABLE_PREFIX: 'checkout-store-test',
  PAYMENT_GATEWAY_BASE_URL: 'https://gateway.test/v1/',
  PAYMENT_GATEWAY_PUBLIC_KEY: 'pub_test_x',
  PAYMENT_GATEWAY_PRIVATE_KEY: 'prv_test_x',
  PAYMENT_GATEWAY_INTEGRITY_SECRET: 'test_integrity_x',
  PAYMENT_GATEWAY_EVENTS_SECRET: 'test_events_x',
};

describe('loadConfig', () => {
  it('applies defaults and normalizes values', () => {
    const result = loadConfig(validEnv);

    expect(result).toEqual({
      ok: true,
      value: {
        port: 3000,
        logLevel: 'info',
        corsOrigins: ['http://localhost:5173', 'https://shop.example.com'],
        fees: { baseFeeInCents: 500_000, deliveryFeeInCents: 800_000 },
        dynamo: { region: 'us-east-1', endpoint: undefined, tablePrefix: 'checkout-store-test' },
        paymentGateway: {
          baseUrl: 'https://gateway.test/v1',
          publicKey: 'pub_test_x',
          privateKey: 'prv_test_x',
          integritySecret: 'test_integrity_x',
          eventsSecret: 'test_events_x',
          timeoutMs: 10_000,
        },
      },
    });
  });

  it('reads explicit numeric values and the dynamo endpoint', () => {
    const result = loadConfig({
      ...validEnv,
      PORT: '4000',
      LOG_LEVEL: 'warn',
      BASE_FEE_IN_CENTS: '100',
      DELIVERY_FEE_IN_CENTS: '200',
      DYNAMODB_ENDPOINT: 'http://localhost:8000',
      PAYMENT_GATEWAY_TIMEOUT_MS: '5000',
    });

    expect(result).toMatchObject({
      ok: true,
      value: {
        port: 4000,
        logLevel: 'warn',
        fees: { baseFeeInCents: 100, deliveryFeeInCents: 200 },
        dynamo: { endpoint: 'http://localhost:8000' },
        paymentGateway: { timeoutMs: 5000 },
      },
    });
  });

  it('reports every missing or invalid variable', () => {
    const result = loadConfig({
      PORT: 'abc',
      LOG_LEVEL: 'loud',
      BASE_FEE_IN_CENTS: '-1',
      PAYMENT_GATEWAY_BASE_URL: 'not a url',
    });

    expect(result).toEqual(
      err([
        'PORT must be a non-negative integer',
        'LOG_LEVEL must be one of fatal, error, warn, info, debug, trace, silent',
        'CORS_ORIGIN is required',
        'BASE_FEE_IN_CENTS must be a non-negative integer',
        'AWS_REGION is required',
        'DYNAMODB_TABLE_PREFIX is required',
        'PAYMENT_GATEWAY_BASE_URL must be a URL',
        'PAYMENT_GATEWAY_PUBLIC_KEY is required',
        'PAYMENT_GATEWAY_PRIVATE_KEY is required',
        'PAYMENT_GATEWAY_INTEGRITY_SECRET is required',
        'PAYMENT_GATEWAY_EVENTS_SECRET is required',
      ]),
    );
  });

  it('requires the gateway base url', () => {
    const { PAYMENT_GATEWAY_BASE_URL: _omitted, ...env } = validEnv;

    expect(loadConfig(env)).toMatchObject({
      ok: false,
      error: ['PAYMENT_GATEWAY_BASE_URL is required'],
    });
  });
});
