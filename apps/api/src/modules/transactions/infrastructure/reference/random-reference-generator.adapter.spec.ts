import { fixedClock } from '@test/support/time';
import { unwrap } from '@test/support/unwrap';
import { createReferenceGenerator } from './random-reference-generator.adapter';

describe('createReferenceGenerator', () => {
  it('builds unique references from the clock and random bytes', () => {
    const generator = createReferenceGenerator(fixedClock(new Date(1_700_000_000_000)));

    const first = unwrap(generator.generate()).value;
    const second = unwrap(generator.generate()).value;

    expect(first).toMatch(/^CS-LOYW3V28-[0-9A-F]{8}$/);
    expect(first).not.toBe(second);
  });
});
