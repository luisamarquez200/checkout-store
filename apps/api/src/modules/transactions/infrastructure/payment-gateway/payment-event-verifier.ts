import { createHash, timingSafeEqual } from 'node:crypto';
import { type InvalidInputError, invalidInput } from '../../../../shared/domain-error';
import { err, ok, type Result } from '../../../../shared/result';
import type { PaymentEvent } from '../../application/process-payment-event.use-case';
import { toStatusMessage, toTransactionStatus } from './gateway-status';

export type VerifiedEvent = { kind: 'transaction'; event: PaymentEvent } | { kind: 'ignored' };

const TRANSACTION_UPDATED = 'transaction.updated';

type Primitive = string | number | boolean;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isPrimitive = (value: unknown): value is Primitive =>
  ['string', 'number', 'boolean'].includes(typeof value);

const resolvePath = (data: Record<string, unknown>, path: string): unknown =>
  path.split('.').reduce<unknown>((node, key) => (isRecord(node) ? node[key] : undefined), data);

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
export class PaymentEventVerifier {
  constructor(private readonly eventsSecret: string) {}

  verify(body: unknown): Result<VerifiedEvent, InvalidInputError> {
    if (!isRecord(body) || !isRecord(body.data) || !isRecord(body.signature)) {
      return invalid('Malformed event');
    }
    const { properties, checksum } = body.signature;
    if (
      !Array.isArray(properties) ||
      !properties.every((property) => typeof property === 'string') ||
      typeof checksum !== 'string' ||
      !isPrimitive(body.timestamp)
    ) {
      return invalid('Malformed event signature');
    }

    const values = properties.map((property) =>
      resolvePath(body.data as Record<string, unknown>, property),
    );
    if (!values.every(isPrimitive)) return invalid('Malformed event signature');

    const expected = sha256(`${values.join('')}${body.timestamp}${this.eventsSecret}`);
    if (!safeEqualHex(expected, checksum)) return invalid('Invalid event signature');

    if (body.event !== TRANSACTION_UPDATED) return ok({ kind: 'ignored' });
    return this.toTransactionEvent(body.data.transaction);
  }

  private toTransactionEvent(transaction: unknown): Result<VerifiedEvent, InvalidInputError> {
    if (
      !isRecord(transaction) ||
      typeof transaction.id !== 'string' ||
      typeof transaction.reference !== 'string' ||
      typeof transaction.amount_in_cents !== 'number' ||
      typeof transaction.currency !== 'string'
    ) {
      return invalid('Malformed transaction event');
    }
    return ok({
      kind: 'transaction',
      event: {
        externalId: transaction.id,
        reference: transaction.reference,
        status: toTransactionStatus(transaction.status),
        amountInCents: transaction.amount_in_cents,
        currency: transaction.currency,
        statusMessage: toStatusMessage(transaction.status_message),
      },
    });
  }
}
