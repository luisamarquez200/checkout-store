import type { HttpClient, HttpResult } from '@/shared/lib/http-client';
import type { AcceptanceTokens } from '@/features/checkout/domain/acceptance-tokens';
import { acceptanceTokensSchema } from './acceptance-tokens.schema';

export interface CheckoutApi {
  getAcceptanceTokens(): HttpResult<AcceptanceTokens>;
}

export const createCheckoutApi = (http: HttpClient): CheckoutApi => ({
  getAcceptanceTokens: () => http.get('/payments/acceptance-tokens', acceptanceTokensSchema),
});
