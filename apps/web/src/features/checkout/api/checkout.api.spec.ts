import { HttpErrorKind } from '@/shared/lib/http-client';
import { err, ok } from '@/shared/lib/result';
import { ACCEPTANCE_TOKENS } from '@test/builders/checkout.builder';
import { FakeHttpClient } from '@test/fakes/fake-http-client';
import { createCheckoutApi } from './checkout.api';

describe('createCheckoutApi', () => {
  it('reads the acceptance tokens from the backend', async () => {
    const http = new FakeHttpClient().answerWith(ok(ACCEPTANCE_TOKENS));

    await expect(createCheckoutApi(http).getAcceptanceTokens()).resolves.toEqual(
      ok(ACCEPTANCE_TOKENS),
    );
    expect(http.requests[0]?.path).toBe('/payments/acceptance-tokens');
  });

  it('rejects contracts without a valid permalink', async () => {
    const http = new FakeHttpClient().answerWith(
      ok({ ...ACCEPTANCE_TOKENS, endUserPolicy: { token: 't', permalink: 'nope' } }),
    );

    await expect(createCheckoutApi(http).getAcceptanceTokens()).resolves.toEqual(
      err({ kind: HttpErrorKind.INVALID_RESPONSE, messages: [] }),
    );
  });
});
