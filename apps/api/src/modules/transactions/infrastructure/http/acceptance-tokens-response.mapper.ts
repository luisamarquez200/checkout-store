import type { AcceptanceTokens } from '@modules/transactions/domain/payment-gateway.port';
import type { AcceptanceTokensResponse } from './acceptance-tokens-response.dto';

export const toAcceptanceTokensResponse = ({
  endUserPolicy,
  personalDataAuthorization,
}: AcceptanceTokens): AcceptanceTokensResponse => ({
  endUserPolicy: { token: endUserPolicy.token, permalink: endUserPolicy.permalink },
  personalDataAuthorization: {
    token: personalDataAuthorization.token,
    permalink: personalDataAuthorization.permalink,
  },
});
