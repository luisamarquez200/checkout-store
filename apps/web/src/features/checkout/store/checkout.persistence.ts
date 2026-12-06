import { z } from 'zod';
import { CheckoutStep } from '@/features/checkout/domain/checkout-step';
import type { DeliveryFormValues } from '@/features/checkout/domain/delivery-validation';
import { type CheckoutState, initialCheckoutState } from './checkout.slice';

/** The only checkout data that survives a reload. No card data, no card token. */
export interface PersistedCheckout {
  step: CheckoutStep;
  selection: { productId: string; quantity: number } | null;
  delivery: DeliveryFormValues | null;
}

const deliverySchema: z.ZodType<DeliveryFormValues> = z.object({
  fullName: z.string(),
  email: z.string(),
  phone: z.string(),
  addressLine: z.string(),
  city: z.string(),
  region: z.string(),
  postalCode: z.string(),
});

export const persistedCheckoutSchema: z.ZodType<PersistedCheckout> = z.object({
  step: z.enum(CheckoutStep),
  selection: z
    .object({ productId: z.string().min(1), quantity: z.number().int().positive() })
    .nullable(),
  delivery: deliverySchema.nullable(),
});

export const toPersistedCheckout = ({
  step,
  selection,
  delivery,
}: CheckoutState): PersistedCheckout => ({ step, selection, delivery });

/** Steps that need the in-memory card token or a selection fall back to a step that works. */
const resumableStep = ({ step, selection }: PersistedCheckout): CheckoutStep => {
  if (step === CheckoutStep.RESULT) return step;
  if (!selection) return CheckoutStep.PRODUCT;
  return step === CheckoutStep.SUMMARY ? CheckoutStep.PAYMENT : step;
};

export const restoreCheckout = (persisted: PersistedCheckout): CheckoutState => ({
  ...initialCheckoutState,
  step: resumableStep(persisted),
  selection: persisted.selection,
  delivery: persisted.delivery,
});
