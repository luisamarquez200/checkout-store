import type { AcceptanceTokens, CheckoutApi } from '@/features/checkout';
import type { HttpError, HttpResult } from '@/shared/lib/http-client';
import { ok, type Result } from '@/shared/lib/result';
import { ACCEPTANCE_TOKENS } from '@test/builders/checkout.builder';

export class FakeCheckoutApi implements CheckoutApi {
  calls = 0;
  private answer: Result<AcceptanceTokens, HttpError> = ok(ACCEPTANCE_TOKENS);

  answerWith(answer: Result<AcceptanceTokens, HttpError>): this {
    this.answer = answer;
    return this;
  }

  getAcceptanceTokens(): HttpResult<AcceptanceTokens> {
    this.calls += 1;
    return Promise.resolve(this.answer);
  }
}
