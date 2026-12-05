import { andThen, combine, err, map, ok, type Result } from './result';

describe('Result', () => {
  it('builds success and failure values', () => {
    expect(ok(1)).toEqual({ ok: true, value: 1 });
    expect(err('boom')).toEqual({ ok: false, error: 'boom' });
  });

  describe('map', () => {
    it('transforms the value of a success', () => {
      expect(map(ok(2), (value) => value * 3)).toEqual(ok(6));
    });

    it('keeps a failure untouched', () => {
      const failure: Result<number, string> = err('boom');
      const fn = jest.fn((value: number) => value);

      expect(map(failure, fn)).toBe(failure);
      expect(fn).not.toHaveBeenCalled();
    });
  });

  describe('andThen', () => {
    it('chains a success into the next step', () => {
      expect(andThen(ok(2), (value) => ok(value + 1))).toEqual(ok(3));
    });

    it('lets the next step fail', () => {
      expect(andThen(ok(2), () => err('next failed'))).toEqual(err('next failed'));
    });

    it('short-circuits on a failure', () => {
      const failure: Result<number, string> = err('boom');
      const fn = jest.fn(() => ok(1));

      expect(andThen(failure, fn)).toBe(failure);
      expect(fn).not.toHaveBeenCalled();
    });
  });

  describe('combine', () => {
    it('collects every value when all succeed', () => {
      expect(combine([ok(1), ok(2)])).toEqual(ok([1, 2]));
    });

    it('collects every error when some fail', () => {
      expect(combine<number, string>([ok(1), err(['a']), err(['b', 'c'])])).toEqual(
        err(['a', 'b', 'c']),
      );
    });
  });
});
