import type { CardTokenizer, CardToTokenize } from '@/features/checkout';
import type { HttpError, HttpResult } from '@/shared/lib/http-client';
import { ok, type Result } from '@/shared/lib/result';
import { CARD_TOKEN } from '@test/builders/checkout.builder';

export class FakeCardTokenizer implements CardTokenizer {
  readonly cards: CardToTokenize[] = [];
  private answer: Result<string, HttpError> = ok(CARD_TOKEN);

  answerWith(answer: Result<string, HttpError>): this {
    this.answer = answer;
    return this;
  }

  tokenize(card: CardToTokenize): HttpResult<string> {
    this.cards.push(card);
    return Promise.resolve(this.answer);
  }
}
