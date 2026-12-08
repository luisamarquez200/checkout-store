import { createCardTokenizer, createCheckoutApi } from '@/features/checkout';
import { createProductsApi } from '@/features/products';
import { createTransactionsApi } from '@/features/transaction';
import type { AppEnv } from '@/shared/config/env';
import { createHttpClient } from '@/shared/lib/http-client';
import type { AppServices } from './store';

export const API_TIMEOUT_MS = 15_000;
export const GATEWAY_TIMEOUT_MS = 20_000;
export const CORRELATION_ID_HEADER = 'x-correlation-id';

export const createServices = (env: AppEnv): AppServices => {
  const api = createHttpClient({
    baseUrl: env.apiUrl,
    timeoutMs: API_TIMEOUT_MS,
    defaultHeaders: () => ({ [CORRELATION_ID_HEADER]: crypto.randomUUID() }),
  });
  // No custom headers: the gateway's CORS policy only allows its own.
  const gateway = createHttpClient({
    baseUrl: env.paymentGatewayBaseUrl,
    timeoutMs: GATEWAY_TIMEOUT_MS,
  });

  return {
    productsApi: createProductsApi(api),
    checkoutApi: createCheckoutApi(api),
    transactionsApi: createTransactionsApi(api),
    cardTokenizer: createCardTokenizer(gateway, env.paymentPublicKey),
  };
};
