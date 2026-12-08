export const CheckoutStep = {
  PRODUCT: 'PRODUCT',
  PAYMENT: 'PAYMENT',
  SUMMARY: 'SUMMARY',
  RESULT: 'RESULT',
} as const;
export type CheckoutStep = (typeof CheckoutStep)[keyof typeof CheckoutStep];

export const CHECKOUT_STEPS: readonly CheckoutStep[] = [
  CheckoutStep.PRODUCT,
  CheckoutStep.PAYMENT,
  CheckoutStep.SUMMARY,
  CheckoutStep.RESULT,
];

export const stepIndexOf = (step: CheckoutStep): number => CHECKOUT_STEPS.indexOf(step);

/** The progress is only shown once a purchase has started (steps 2 to 4). */
export const isProgressVisible = (step: CheckoutStep): boolean => step !== CheckoutStep.PRODUCT;
