import { ok } from '@/shared/lib/result';
import { A_CARD_TO_TOKENIZE, CARD_TOKEN } from '@test/builders/checkout.builder';
import { FakeHttpClient } from '@test/fakes/fake-http-client';
import { createCardTokenizer } from './card-tokenizer.api';

describe('createCardTokenizer', () => {
  it('tokenizes the card with the public key and returns only the token', async () => {
    const http = new FakeHttpClient().answerWith(
      ok({ status: 'CREATED', data: { id: CARD_TOKEN, brand: 'VISA', last_four: '4242' } }),
    );

    const result = await createCardTokenizer(http, 'pub_test_key').tokenize(A_CARD_TO_TOKENIZE);

    expect(result).toEqual(ok(CARD_TOKEN));
    expect(http.requests).toEqual([
      {
        method: 'POST',
        path: '/tokens/cards',
        body: {
          number: '4242424242424242',
          cvc: '123',
          exp_month: '08',
          exp_year: '28',
          card_holder: 'Ana Gómez',
        },
        headers: { Authorization: 'Bearer pub_test_key' },
      },
    ]);
  });
});
