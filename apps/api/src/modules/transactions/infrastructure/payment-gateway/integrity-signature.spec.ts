import { createHash } from 'node:crypto';
import { buildIntegritySignature } from './integrity-signature';

describe('buildIntegritySignature', () => {
  it('hashes reference, amount, currency and secret in that order as lowercase hex', () => {
    expect(buildIntegritySignature('REF1', 100, 'COP', 'secret')).toBe(
      '65cad4b60497a021c9064e3fd0c208dffc5c218745eeb7ef86e0f58f55e19e86',
    );
  });

  it('changes when any part changes', () => {
    const expected = createHash('sha256').update('REF1101COPsecret').digest('hex');

    expect(buildIntegritySignature('REF1', 101, 'COP', 'secret')).toBe(expected);
  });
});
