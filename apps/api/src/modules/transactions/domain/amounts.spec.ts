import { FEES } from '../../../../test/fixtures/transactions';
import { invalidInput } from '../../../shared/domain-error';
import { err, ok } from '../../../shared/result';
import { calculateAmounts } from './amounts';

describe('calculateAmounts', () => {
  it('adds the unit price times quantity plus both fees once', () => {
    expect(calculateAmounts(10_000_000, 2, FEES)).toEqual(
      ok({
        productAmountInCents: 20_000_000,
        baseFeeInCents: 500_000,
        deliveryFeeInCents: 800_000,
        totalInCents: 21_300_000,
      }),
    );
  });

  it.each([
    ['a fractional price', 10.5, 1, FEES],
    ['a negative fee', 100, 1, { ...FEES, baseFeeInCents: -1 }],
    ['a zero quantity', 100, 0, FEES],
    ['a fractional quantity', 100, 1.5, FEES],
  ])('rejects %s', (_case, price, quantity, fees) => {
    expect(calculateAmounts(price, quantity, fees)).toEqual(
      err(invalidInput(['amounts must be non-negative integers in cents'])),
    );
  });

  it('rejects totals beyond the safe integer range', () => {
    expect(calculateAmounts(Number.MAX_SAFE_INTEGER, 2, FEES)).toEqual(
      err(invalidInput(['total amount is too large'])),
    );
  });
});
