import { summarizeOrder } from './order-summary';

describe('summarizeOrder', () => {
  it('adds the fees to the product amount, all in cents', () => {
    expect(
      summarizeOrder(10_000_000, 2, { baseFeeInCents: 500_000, deliveryFeeInCents: 800_000 }),
    ).toEqual({
      productAmountInCents: 20_000_000,
      baseFeeInCents: 500_000,
      deliveryFeeInCents: 800_000,
      totalInCents: 21_300_000,
    });
  });
});
