import type { AppEnv } from '@/shared/config/env';

export const env: AppEnv = {
  apiUrl: 'http://localhost:3000/api/v1',
  paymentGatewayBaseUrl: 'https://payment-gateway.test/v1',
  paymentPublicKey: 'pub_test_key',
  fees: { baseFeeInCents: 500_000, deliveryFeeInCents: 800_000 },
};
