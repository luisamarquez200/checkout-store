import { createProductsApi } from '@/features/products';
import type { AppEnv } from '@/shared/config/env';
import { createHttpClient } from '@/shared/lib/http-client';
import type { AppServices } from './store';

export const API_TIMEOUT_MS = 15_000;
export const CORRELATION_ID_HEADER = 'x-correlation-id';

export const createServices = (env: AppEnv): AppServices => {
  const api = createHttpClient({
    baseUrl: env.apiUrl,
    timeoutMs: API_TIMEOUT_MS,
    defaultHeaders: () => ({ [CORRELATION_ID_HEADER]: crypto.randomUUID() }),
  });

  return { productsApi: createProductsApi(api) };
};
