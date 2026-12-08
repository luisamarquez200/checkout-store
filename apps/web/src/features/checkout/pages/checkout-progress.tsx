import { Stepper } from '@/shared/ui/stepper';
import { CHECKOUT_TEXT } from '@/features/checkout/constants';
import {
  type CheckoutStep,
  isProgressVisible,
  stepIndexOf,
} from '@/features/checkout/domain/checkout-step';

export interface CheckoutProgressProps {
  step: CheckoutStep;
}

export function CheckoutProgress({ step }: CheckoutProgressProps) {
  if (!isProgressVisible(step)) return null;
  return (
    <Stepper
      steps={CHECKOUT_TEXT.steps}
      current={stepIndexOf(step)}
      label={CHECKOUT_TEXT.stepsLabel}
    />
  );
}
