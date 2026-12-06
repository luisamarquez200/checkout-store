import { createHash } from 'node:crypto';
import { invalidInput } from '@shared/domain-error';
import { err, ok } from '@shared/result';
import { PaymentEventVerifierAdapter, VerifiedEventKind } from './payment-event-verifier.adapter';

const SECRET = 'test_events_secret';
const PROPERTIES = ['transaction.id', 'transaction.status', 'transaction.amount_in_cents'];

const transaction = {
  id: '1234-1610641025-49201',
  reference: 'CS-REF-1',
  status: 'APPROVED',
  amount_in_cents: 4_490_000,
  currency: 'COP',
  status_message: null,
};

const sign = (values: string, timestamp: number) =>
  createHash('sha256').update(`${values}${timestamp}${SECRET}`).digest('hex');

const buildEvent = (overrides: Record<string, unknown> = {}) => ({
  event: 'transaction.updated',
  data: { transaction },
  environment: 'test',
  signature: {
    properties: PROPERTIES,
    checksum: sign('1234-1610641025-49201APPROVED4490000', 1530291411),
  },
  timestamp: 1530291411,
  sent_at: '2018-07-20T16:45:05.000Z',
  ...overrides,
});

describe('PaymentEventVerifierAdapter', () => {
  const verifier = new PaymentEventVerifierAdapter(SECRET);

  it('accepts a correctly signed transaction event', () => {
    expect(verifier.verify(buildEvent())).toEqual(
      ok({
        kind: VerifiedEventKind.TRANSACTION,
        event: {
          externalId: transaction.id,
          reference: 'CS-REF-1',
          status: 'APPROVED',
          amountInCents: 4_490_000,
          currency: 'COP',
          statusMessage: undefined,
        },
      }),
    );
  });

  it('compares the checksum case-insensitively', () => {
    const event = buildEvent();
    event.signature.checksum = event.signature.checksum.toUpperCase();

    expect(verifier.verify(event)).toMatchObject({ ok: true });
  });

  it.each([
    ['a tampered status', { data: { transaction: { ...transaction, status: 'DECLINED' } } }],
    ['a different timestamp', { timestamp: 1530291412 }],
    ['a checksum with another length', { signature: { properties: PROPERTIES, checksum: 'abc' } }],
  ])('rejects %s', (_case, overrides) => {
    expect(verifier.verify(buildEvent(overrides))).toEqual(
      err(invalidInput(['Invalid event signature'])),
    );
  });

  it.each([
    ['a non object body', 'nope'],
    ['a missing data', buildEvent({ data: undefined })],
    ['an array as data', buildEvent({ data: [] })],
    ['a missing signature', buildEvent({ signature: undefined })],
  ])('rejects %s as malformed', (_case, body) => {
    expect(verifier.verify(body)).toEqual(err(invalidInput(['Malformed event'])));
  });

  it.each([
    ['properties that are not strings', { signature: { properties: [1], checksum: 'x' } }],
    ['a missing checksum', { signature: { properties: PROPERTIES } }],
    ['a missing timestamp', { timestamp: undefined }],
  ])('rejects %s as a malformed event', (_case, overrides) => {
    expect(verifier.verify(buildEvent(overrides))).toEqual(err(invalidInput(['Malformed event'])));
  });

  it.each([
    ['goes through a primitive', 'transaction.id.deep'],
    ['does not resolve', 'transaction.unknown'],
  ])('rejects a signed property that %s', (_case, property) => {
    const event = buildEvent({ signature: { properties: [property], checksum: 'x' } });

    expect(verifier.verify(event)).toEqual(err(invalidInput(['Malformed event signature'])));
  });

  it('ignores other signed event types', () => {
    const data = { nequi_token: { id: 'nequi-1', status: 'APPROVED' } };
    const event = buildEvent({
      event: 'nequi_token.updated',
      data,
      signature: {
        properties: ['nequi_token.id', 'nequi_token.status'],
        checksum: sign('nequi-1APPROVED', 1530291411),
      },
    });

    expect(verifier.verify(event)).toEqual(ok({ kind: VerifiedEventKind.IGNORED }));
  });

  it('rejects a signed transaction event without the required fields', () => {
    const data = { transaction: { id: 'ext-1' } };
    const event = buildEvent({
      data,
      signature: { properties: ['transaction.id'], checksum: sign('ext-1', 1530291411) },
    });

    expect(verifier.verify(event)).toEqual(err(invalidInput(['Malformed transaction event'])));
  });
});
