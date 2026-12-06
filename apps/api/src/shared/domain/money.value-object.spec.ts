import { invalidInput } from '@shared/domain-error';
import { err } from '@shared/result';
import { unwrap } from '@test/support/unwrap';
import { Currency, Money } from './money.value-object';
import { Quantity } from './quantity.value-object';

const cop = (cents: number): Money => unwrap(Money.create(cents));

describe('Money', () => {
  it('creates an integer amount in COP by default', () => {
    expect(cop(500_000)).toMatchObject({ amountInCents: 500_000, currency: Currency.COP });
  });

  it.each([-1, 10.5, Number.NaN, Number.MAX_SAFE_INTEGER + 1])(
    'rejects %p cents because money is a non-negative integer',
    (cents) => {
      expect(Money.create(cents)).toEqual(
        err(invalidInput(['amount must be a non-negative integer in cents'])),
      );
    },
  );

  it('adds amounts of the same currency', () => {
    expect(unwrap(cop(100).add(cop(250)))).toEqual(cop(350));
  });

  it('rejects adding different currencies', () => {
    const usd = { amountInCents: 1, currency: 'USD' } as unknown as Money; // invalid by design: only COP exists

    expect(cop(100).add(usd)).toEqual(err(invalidInput(['currencies do not match'])));
  });

  it('multiplies by a quantity', () => {
    expect(unwrap(cop(1_000).multiply(unwrap(Quantity.create(3))))).toEqual(cop(3_000));
  });

  it('compares by value', () => {
    expect(cop(100).equals(cop(100))).toBe(true);
    expect(cop(100).equals(cop(101))).toBe(false);
  });

  it('is immutable', () => {
    expect(Object.isFrozen(cop(1))).toBe(true);
  });
});
