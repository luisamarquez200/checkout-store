import { randomBytes, randomUUID } from 'node:crypto';
import type { ReferenceGenerator } from '@/modules/transactions/domain/reference-generator.port';
import type { Clock } from '@/shared/ports/clock.port';
import type { IdGenerator } from '@/shared/ports/id-generator.port';

export const uuidGenerator: IdGenerator = { generate: () => randomUUID() };

export const systemClock: Clock = { now: () => new Date() };

/** Unique, URL-safe payment reference, e.g. `CS-MIKX2Z1A-9F3A01BC`. */
export const createReferenceGenerator = (clock: Clock): ReferenceGenerator => ({
  generate: () =>
    `CS-${clock.now().getTime().toString(36).toUpperCase()}-${randomBytes(4).toString('hex').toUpperCase()}`,
});
