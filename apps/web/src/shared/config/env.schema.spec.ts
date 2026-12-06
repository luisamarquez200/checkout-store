import { parseEnv } from './env.schema';

const valid = {
  VITE_API_URL: 'http://localhost:3000/api/v1/',
  VITE_PAYMENT_GATEWAY_BASE_URL: 'https://sandbox.example.com/v1',
  VITE_PAYMENT_PUBLIC_KEY: 'pub_test_abc',
};

describe('parseEnv', () => {
  it('reads the variables and trims trailing slashes', () => {
    expect(parseEnv(valid)).toEqual({
      apiUrl: 'http://localhost:3000/api/v1',
      paymentGatewayBaseUrl: 'https://sandbox.example.com/v1',
      paymentPublicKey: 'pub_test_abc',
    });
  });

  it('names every invalid variable', () => {
    expect(() =>
      parseEnv({ ...valid, VITE_API_URL: 'nope', VITE_PAYMENT_PUBLIC_KEY: 'prv_test_secret' }),
    ).toThrow('Invalid environment variables: VITE_API_URL, VITE_PAYMENT_PUBLIC_KEY');
  });
});
