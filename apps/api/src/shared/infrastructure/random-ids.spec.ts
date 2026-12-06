import { unwrap } from '@test/support/unwrap';
import { createReferenceGenerator, systemClock, uuidGenerator } from './random-ids';

describe('random ids', () => {
  it('generates v4 uuids', () => {
    expect(uuidGenerator.generate()).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
  });

  it('reads the system time', () => {
    const before = Date.now();
    expect(systemClock.now().getTime()).toBeGreaterThanOrEqual(before);
  });

  it('builds unique references from the clock and random bytes', () => {
    const generator = createReferenceGenerator({ now: () => new Date(1_700_000_000_000) });

    const first = unwrap(generator.generate()).value;
    const second = unwrap(generator.generate()).value;

    expect(first).toMatch(/^CS-LOYW3V28-[0-9A-F]{8}$/);
    expect(first).not.toBe(second);
  });
});
