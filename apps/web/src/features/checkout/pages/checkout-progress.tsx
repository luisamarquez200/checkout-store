import { Stepper } from '@/shared/ui/stepper';
import { CHECKOUT_TEXT } from '@/features/checkout/constants';
import { type CheckoutStep, stepIndexOf } from '@/features/checkout/domain/checkout-step';

export interface CheckoutProgressProps {
  step: CheckoutStep;
}

export function CheckoutProgress({ step }: CheckoutProgressProps) {
  return (
    <Stepper
      steps={CHECKOUT_TEXT.steps}
      current={stepIndexOf(step)}
      label={CHECKOUT_TEXT.stepsLabel}
    />
  );
}
