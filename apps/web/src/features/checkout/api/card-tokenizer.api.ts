import { z } from 'zod';
import type { HttpClient, HttpResult } from '@/shared/lib/http-client';
import type { CardToTokenize } from '@/features/checkout/domain/prepared-card';

export interface CardTokenizer {
  /** Resolves with the card token; the card itself only travels browser → gateway. */
  tokenize(card: CardToTokenize): HttpResult<string>;
}

const tokenResponseSchema = z
  .object({ data: z.object({ id: z.string().min(1) }) })
  .transform(({ data }) => data.id);

/** `gatewayHttp` points at the gateway base URL; only the PUBLIC key is used here. */
export const createCardTokenizer = (gatewayHttp: HttpClient, publicKey: string): CardTokenizer => ({
  tokenize: (card) =>
    gatewayHttp.post(
      '/tokens/cards',
      {
        number: card.number,
        cvc: card.cvc,
        exp_month: card.expMonth,
        exp_year: card.expYear,
        card_holder: card.holder,
      },
      tokenResponseSchema,
      { Authorization: `Bearer ${publicKey}` },
    ),
});
