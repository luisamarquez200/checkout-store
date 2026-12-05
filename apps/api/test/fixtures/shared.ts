import type { Clock } from '../../src/shared/ports/clock.port';
import type { IdGenerator } from '../../src/shared/ports/id-generator.port';

export const NOW = new Date('2026-03-01T12:00:00.000Z');

export const fixedClock = (): Clock => ({ now: () => NOW });

export const sequentialIds = (...ids: string[]): jest.Mocked<IdGenerator> => {
  const generate = jest.fn<string, []>();
  ids.forEach((id) => generate.mockReturnValueOnce(id));
  return { generate };
};
