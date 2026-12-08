import { createHash, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import type { PaymentEvent } from '@modules/transactions/application/process-payment-event.use-case';
import { type InvalidInputError, invalidInput } from '@shared/domain-error';
import { err, ok, type Result } from '@shared/result';
import { gatewayStatusSchema, statusMessageSchema } from './gateway-payload.mapper';

export const VerifiedEventKind = { TRANSACTION: 'TRANSACTION', IGNORED: 'IGNORED' } as const;

export type VerifiedEvent =
  | { kind: typeof VerifiedEventKind.TRANSACTION; event: PaymentEvent }
  | { kind: typeof VerifiedEventKind.IGNORED };

const TRANSACTION_UPDATED = 'transaction.updated';

const primitiveSchema = z.union([z.string(), z.number(), z.boolean()]);

const signedEventSchema = z.object({
  event: z.string(),
  data: z.record(z.string(), z.unknown()),
  signature: z.object({ properties: z.array(z.string()), checksum: z.string() }),
  timestamp: primitiveSchema,
});

const transactionEventSchema = z.object({
  transaction: z.object({
    id: z.string(),
    reference: z.string(),
    status: gatewayStatusSchema,
    amount_in_cents: z.number(),
    currency: z.string(),
    status_message: statusMessageSchema,
  }),
});

const resolvePath = (data: unknown, path: string): unknown =>
  path.split('.').reduce<unknown>((node, key) => {
    const record = z.record(z.string(), z.unknown()).safeParse(node);
    return record.success ? record.data[key] : undefined;
  }, data);

const sha256 = (value: string): string => createHash('sha256').update(value).digest('hex');

const safeEqualHex = (expected: string, received: string): boolean => {
  const a = Buffer.from(expected.toLowerCase());
  const b = Buffer.from(received.toLowerCase());
  return a.length === b.length && timingSafeEqual(a, b);
};

const invalid = (reason: string): Result<never, InvalidInputError> => err(invalidInput([reason]));

/**
 * Verifies the gateway event checksum: SHA-256 of the values named in `signature.properties`
 * (in order, read from `data`), followed by `timestamp` and the events secret.
 */
export class PaymentEventVerifierAdapter {
  constructor(private readonly eventsSecret: string) {}

  verify(body: unknown): Result<VerifiedEvent, InvalidInputError> {
    const parsed = signedEventSchema.safeParse(body);
    if (!parsed.success) return invalid('Malformed event');
    const { event, data, signature, timestamp } = parsed.data;

    const values = z
      .array(primitiveSchema)
      .safeParse(signature.properties.map((property) => resolvePath(data, property)));
    if (!values.success) return invalid('Malformed event signature');

    const expected = sha256(`${values.data.join('')}${timestamp}${this.eventsSecret}`);
    if (!safeEqualHex(expected, signature.checksum)) return invalid('Invalid event signature');

    if (event !== TRANSACTION_UPDATED) return ok({ kind: VerifiedEventKind.IGNORED });
    return this.toTransactionEvent(data);
  }

  private toTransactionEvent(data: unknown): Result<VerifiedEvent, InvalidInputError> {
    const parsed = transactionEventSchema.safeParse(data);
    if (!parsed.success) return invalid('Malformed transaction event');
    const { transaction } = parsed.data;
    return ok({
      kind: VerifiedEventKind.TRANSACTION,
      event: {
        externalId: transaction.id,
        reference: transaction.reference,
        status: transaction.status,
        amountInCents: transaction.amount_in_cents,
        currency: transaction.currency,
        statusMessage: transaction.status_message,
      },
    });
  }
}
