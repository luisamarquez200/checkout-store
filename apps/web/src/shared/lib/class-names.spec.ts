import { cx } from './class-names';

describe('cx', () => {
  it('joins only the truthy class names', () => {
    expect(cx('a', false, undefined, 'b', null, '')).toBe('a b');
  });
});
