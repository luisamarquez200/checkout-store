import type { Server } from 'node:http';
import { setTimeout as sleep } from 'node:timers/promises';
import request from 'supertest';
import { z } from 'zod';
import type { PaymentGatewayConfig } from '@config/app-config';

/**
 * Sandbox test cards: the gateway decides the final status from the card number. Any other
 * valid card is refused at tokenization (422), so it never reaches our API.
 */
export const SANDBOX_CARDS = {
  APPROVED: { number: '4242424242424242', brand: 'VISA' },
  DECLINED: { number: '4111111111111111', brand: 'VISA' },
  NOT_A_TEST_CARD: { number: '5555555555554444', brand: 'MASTERCARD' },
} as const;

export class TokenizationError extends Error {
  constructor(readonly status: number) {
    super(`Tokenization failed with ${String(status)}`);
  }
}
export type SandboxCard = (typeof SANDBOX_CARDS)[keyof typeof SANDBOX_CARDS];

const POLL_INTERVAL_MS = 2_000;
const MAX_POLLS = 40;

const tokenResponseSchema = z.object({ data: z.object({ id: z.string().min(1) }) });

export const transactionBodySchema = z.object({
  id: z.string(),
  reference: z.string(),
  status: z.enum(['PENDING', 'APPROVED', 'DECLINED', 'VOIDED', 'ERROR']),
  externalId: z.string().optional(),
  statusMessage: z.string().optional(),
  amounts: z.object({ totalInCents: z.number() }),
  fulfillmentStatus: z.enum(['FULFILLED', 'OUT_OF_STOCK']).optional(),
  deliveryId: z.string().optional(),
});
export type TransactionBody = z.infer<typeof transactionBodySchema>;

const acceptanceSchema = z.object({
  endUserPolicy: z.object({ token: z.string() }),
  personalDataAuthorization: z.object({ token: z.string() }),
});

/** Tokenizes like the browser does: straight to the gateway with the PUBLIC key. */
export const tokenizeCard = async (
  { baseUrl, publicKey }: PaymentGatewayConfig,
  card: SandboxCard,
): Promise<string> => {
  const response = await fetch(`${baseUrl}/tokens/cards`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${publicKey}` },
    body: JSON.stringify({
      number: card.number,
      cvc: '123',
      exp_month: '12',
      exp_year: '30',
      card_holder: 'Ana Gomez',
    }),
  });
  const body: unknown = await response.json();
  if (!response.ok) throw new TokenizationError(response.status);
  return tokenResponseSchema.parse(body).data.id;
};

export const fetchAcceptanceTokens = async (server: Server) => {
  const response = await request(server).get('/api/v1/payments/acceptance-tokens').expect(200);
  return acceptanceSchema.parse(response.body);
};

/** Same body the web app sends: no amounts, only the token and the card summary. */
export const buildOrder = async (
  server: Server,
  gateway: PaymentGatewayConfig,
  { productId, card, quantity = 1 }: { productId: string; card: SandboxCard; quantity?: number },
) => {
  const [cardToken, acceptance] = await Promise.all([
    tokenizeCard(gateway, card),
    fetchAcceptanceTokens(server),
  ]);
  return {
    productId,
    quantity,
    customer: { fullName: 'Ana Gómez', email: 'ana.integration@example.com', phone: '3001234567' },
    deliveryAddress: { addressLine: 'Calle 10 # 20-30', city: 'Medellín', region: 'Antioquia' },
    payment: {
      cardToken,
      acceptanceToken: acceptance.endUserPolicy.token,
      personalDataAuthToken: acceptance.personalDataAuthorization.token,
      installments: 1,
      card: { brand: card.brand, lastFour: card.number.slice(-4) },
    },
  };
};

export const getTransaction = async (server: Server, id: string): Promise<TransactionBody> => {
  const response = await request(server).get(`/api/v1/transactions/${id}`).expect(200);
  return transactionBodySchema.parse(response.body);
};

/** Polls GET /transactions/:id (which asks the gateway) until the status is final. */
export const waitForFinalStatus = async (server: Server, id: string): Promise<TransactionBody> => {
  for (let attempt = 0; attempt < MAX_POLLS; attempt += 1) {
    const transaction = await getTransaction(server, id);
    if (transaction.status !== 'PENDING') return transaction;
    await sleep(POLL_INTERVAL_MS);
  }
  throw new Error(`Transaction ${id} is still PENDING after ${String(MAX_POLLS)} polls`);
};
