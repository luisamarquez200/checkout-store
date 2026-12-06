import { randomBytes, randomUUID } from 'node:crypto';
import type { ReferenceGenerator } from '@modules/transactions/domain/reference-generator.port';
import { TransactionReference } from '@modules/transactions/domain/transaction-reference.value-object';
import type { Clock } from '@shared/ports/clock.port';
import type { IdGenerator } from '@shared/ports/id-generator.port';

const REFERENCE_RANDOM_BYTES = 4;

export const uuidGenerator: IdGenerator = { generate: () => randomUUID() };

export const systemClock: Clock = { now: () => new Date() };

export const createReferenceGenerator = (clock: Clock): ReferenceGenerator => ({
  generate: () =>
    TransactionReference.generate(clock.now(), randomBytes(REFERENCE_RANDOM_BYTES).toString('hex')),
});
