import { CheckoutStep, stepIndexOf } from './checkout-step';

describe('stepIndexOf', () => {
  it('orders the steps of the flow', () => {
    expect(stepIndexOf(CheckoutStep.PRODUCT)).toBe(0);
    expect(stepIndexOf(CheckoutStep.RESULT)).toBe(3);
  });
});
