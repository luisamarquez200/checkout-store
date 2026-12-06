import { createHash } from 'node:crypto';

interface SignedEventInput {
  secret: string;
  transaction: Record<string, unknown>;
  event?: string;
  timestamp?: number;
}

const PROPERTIES = ['transaction.id', 'transaction.status', 'transaction.amount_in_cents'];

/** Builds a gateway event signed the same way the payment gateway signs it. */
export const buildSignedEvent = ({
  secret,
  transaction,
  event = 'transaction.updated',
  timestamp = 1_764_900_000,
}: SignedEventInput) => {
  const values = PROPERTIES.map((property) => transaction[property.split('.')[1] ?? '']).join('');
  return {
    event,
    data: { transaction },
    environment: 'test',
    signature: {
      properties: PROPERTIES,
      checksum: createHash('sha256').update(`${values}${timestamp}${secret}`).digest('hex'),
    },
    timestamp,
    sent_at: '2026-12-05T12:00:00.000Z',
  };
};
