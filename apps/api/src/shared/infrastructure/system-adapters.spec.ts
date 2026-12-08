import { systemClock } from './system-clock.adapter';
import { uuidGenerator } from './uuid-generator.adapter';

describe('system adapters', () => {
  it('generates v4 uuids', () => {
    expect(uuidGenerator.generate()).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
  });

  it('reads the system time', () => {
    const before = Date.now();

    expect(systemClock.now().getTime()).toBeGreaterThanOrEqual(before);
  });
});
