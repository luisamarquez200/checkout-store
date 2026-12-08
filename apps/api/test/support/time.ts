import type { Clock } from '@shared/ports/clock.port';
import type { IdGenerator } from '@shared/ports/id-generator.port';

export const NOW = new Date('2026-03-01T12:00:00.000Z');
export const LATER = new Date('2026-03-01T12:05:00.000Z');

export const fixedClock = (now: Date = NOW): Clock => ({ now: () => now });

/** Returns the given ids in order, then `id-<n>` once they run out. */
export const sequentialIds = (...ids: string[]): IdGenerator => {
  let calls = 0;
  return {
    generate: () => {
      calls += 1;
      return ids[calls - 1] ?? `id-${calls}`;
    },
  };
};
