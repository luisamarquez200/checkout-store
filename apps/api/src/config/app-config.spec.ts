import { existsSync } from 'node:fs';
import { loadConfig, loadDynamoConfig } from './app-config';

jest.mock('node:fs', () => ({ existsSync: jest.fn() }));

const VALID_ENV = {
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
    expect(loadConfig(VALID_ENV)).toEqual({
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

  it('reads explicit values and treats blank ones as missing', () => {
    const result = loadConfig({
      ...VALID_ENV,
      PORT: '4000',
      LOG_LEVEL: 'warn',
      BASE_FEE_IN_CENTS: '',
      DELIVERY_FEE_IN_CENTS: '200',
      DYNAMODB_ENDPOINT: 'http://localhost:8000',
      PAYMENT_GATEWAY_TIMEOUT_MS: '5000',
    });

    expect(result).toMatchObject({
      ok: true,
      value: {
        port: 4000,
        logLevel: 'warn',
        fees: { baseFeeInCents: 500_000, deliveryFeeInCents: 200 },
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

    expect(result.ok).toBe(false);
    expect(result.ok ? [] : result.error).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/^PORT /),
        'LOG_LEVEL must be one of fatal, error, warn, info, debug, trace, silent',
        'BASE_FEE_IN_CENTS must be a non-negative integer',
        'PAYMENT_GATEWAY_BASE_URL must be a URL',
        'PAYMENT_GATEWAY_PRIVATE_KEY is required',
        'AWS_REGION is required',
      ]),
    );
  });

  it('allows no CORS origin when web and API share a domain', () => {
    const { CORS_ORIGIN: _omitted, ...env } = VALID_ENV;

    const result = loadConfig(env);

    expect(result.ok && result.value.corsOrigins).toEqual([]);
  });

  it('requires the gateway base url', () => {
    const { PAYMENT_GATEWAY_BASE_URL: _omitted, ...env } = VALID_ENV;

    expect(loadConfig(env)).toEqual({
      ok: false,
      error: ['PAYMENT_GATEWAY_BASE_URL is required'],
    });
  });

  it('reads process.env and the local .env file by default', () => {
    jest.mocked(existsSync).mockReturnValue(true);
    const loadEnvFile = jest.spyOn(process, 'loadEnvFile').mockImplementation(() => undefined);

    loadConfig();

    expect(loadEnvFile).toHaveBeenCalledWith('.env');
    loadEnvFile.mockRestore();
  });
});

describe('loadDynamoConfig', () => {
  it('only needs the DynamoDB variables', () => {
    jest.mocked(existsSync).mockReturnValue(false);

    expect(loadDynamoConfig({ AWS_REGION: 'us-east-1', DYNAMODB_TABLE_PREFIX: 'dev' })).toEqual({
      ok: true,
      value: { region: 'us-east-1', endpoint: undefined, tablePrefix: 'dev' },
    });
    expect(typeof loadDynamoConfig().ok).toBe('boolean');
  });
});
