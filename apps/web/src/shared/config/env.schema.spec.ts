import { DEFAULT_BASE_FEE_IN_CENTS, DEFAULT_DELIVERY_FEE_IN_CENTS, parseEnv } from './env.schema';

const valid = {
  VITE_API_URL: 'http://localhost:3000/api/v1/',
  VITE_PAYMENT_GATEWAY_BASE_URL: 'https://sandbox.example.com/v1',
  VITE_PAYMENT_PUBLIC_KEY: 'pub_test_abc',
};

describe('parseEnv', () => {
  it('reads the variables, trims trailing slashes and defaults the fees', () => {
    expect(parseEnv(valid)).toEqual({
      apiUrl: 'http://localhost:3000/api/v1',
      paymentGatewayBaseUrl: 'https://sandbox.example.com/v1',
      paymentPublicKey: 'pub_test_abc',
      fees: {
        baseFeeInCents: DEFAULT_BASE_FEE_IN_CENTS,
        deliveryFeeInCents: DEFAULT_DELIVERY_FEE_IN_CENTS,
      },
    });
  });

  it('reads the fees when they are configured', () => {
    const env = parseEnv({
      ...valid,
      VITE_BASE_FEE_IN_CENTS: '100',
      VITE_DELIVERY_FEE_IN_CENTS: '',
    });

    expect(env.fees).toEqual({
      baseFeeInCents: 100,
      deliveryFeeInCents: DEFAULT_DELIVERY_FEE_IN_CENTS,
    });
  });

  it('accepts a same-origin API path', () => {
    expect(parseEnv({ ...valid, VITE_API_URL: '/api/v1' }).apiUrl).toBe('/api/v1');
  });

  it('names every invalid variable', () => {
    expect(() =>
      parseEnv({
        ...valid,
        VITE_API_URL: 'nope',
        VITE_PAYMENT_PUBLIC_KEY: 'prv_test_secret',
        VITE_BASE_FEE_IN_CENTS: '5.5',
      }),
    ).toThrow(
      'Invalid environment variables: VITE_API_URL, VITE_PAYMENT_PUBLIC_KEY, VITE_BASE_FEE_IN_CENTS',
    );
  });
});
