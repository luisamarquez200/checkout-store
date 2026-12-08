import { CheckoutStep, isProgressVisible, stepIndexOf } from './checkout-step';

describe('stepIndexOf', () => {
  it('orders the steps of the flow', () => {
    expect(stepIndexOf(CheckoutStep.PRODUCT)).toBe(0);
    expect(stepIndexOf(CheckoutStep.RESULT)).toBe(3);
  });
});

describe('isProgressVisible', () => {
  it('hides the progress while the customer is browsing products', () => {
    expect(isProgressVisible(CheckoutStep.PRODUCT)).toBe(false);
  });

  it.each([CheckoutStep.PAYMENT, CheckoutStep.SUMMARY, CheckoutStep.RESULT])(
    'shows the progress on the %s step',
    (step) => {
      expect(isProgressVisible(step)).toBe(true);
    },
  );
});
