import { randomBytes } from 'node:crypto';
import type { ReferenceGenerator } from '@modules/transactions/domain/reference-generator.port';
import { TransactionReference } from '@modules/transactions/domain/transaction-reference.value-object';
import type { Clock } from '@shared/ports/clock.port';

const RANDOM_BYTES = 4;

export const createReferenceGenerator = (clock: Clock): ReferenceGenerator => ({
  generate: () =>
    TransactionReference.generate(clock.now(), randomBytes(RANDOM_BYTES).toString('hex')),
});
