import { invalidInput } from '@shared/domain-error';
import { Money } from '@shared/domain/money.value-object';
import { Quantity } from '@shared/domain/quantity.value-object';
import { err } from '@shared/result';
import { FEES } from '@test/builders/transaction.builder';
import { unwrap } from '@test/support/unwrap';
import { TransactionAmounts } from './transaction-amounts.value-object';

const price = (cents: number): Money => unwrap(Money.create(cents));
const units = (value: number): Quantity => unwrap(Quantity.create(value));
const INVALID_AMOUNT = err(invalidInput(['amount must be a non-negative integer in cents']));

describe('TransactionAmounts', () => {
  it('charges price × quantity plus each fee once', () => {
    const amounts = unwrap(TransactionAmounts.calculate(price(10_000_000), units(2), FEES));

    expect(amounts.product.amountInCents).toBe(20_000_000);
    expect(amounts.baseFee.amountInCents).toBe(500_000);
    expect(amounts.deliveryFee.amountInCents).toBe(800_000);
    expect(amounts.total.amountInCents).toBe(21_300_000);
  });

  it('rejects a product amount that overflows a safe integer', () => {
    const huge = price(Number.MAX_SAFE_INTEGER);

    expect(TransactionAmounts.calculate(huge, units(2), FEES)).toEqual(INVALID_AMOUNT);
  });

  it.each([
    ['base fee', { ...FEES, baseFeeInCents: -1 }],
    ['delivery fee', { ...FEES, deliveryFeeInCents: 0.5 }],
  ])('rejects an invalid %s', (_name, fees) => {
    expect(TransactionAmounts.calculate(price(100), units(1), fees)).toEqual(INVALID_AMOUNT);
  });

  it.each([
    ['subtotal', { baseFeeInCents: Number.MAX_SAFE_INTEGER, deliveryFeeInCents: 0 }],
    ['total', { baseFeeInCents: 0, deliveryFeeInCents: Number.MAX_SAFE_INTEGER }],
  ])('rejects a %s that overflows a safe integer', (_name, fees) => {
    expect(TransactionAmounts.calculate(price(100), units(1), fees)).toEqual(INVALID_AMOUNT);
  });

  it('restores stored amounts as they were', () => {
    const amounts = unwrap(TransactionAmounts.calculate(price(100), units(1), FEES));

    const { product, baseFee, deliveryFee, total } = amounts;

    expect(TransactionAmounts.restore({ product, baseFee, deliveryFee, total })).toEqual(amounts);
  });
});
