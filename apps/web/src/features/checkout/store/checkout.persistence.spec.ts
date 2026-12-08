import { CheckoutStep } from '@/features/checkout/domain/checkout-step';
import { aDelivery, A_CARD_SUMMARY, CARD_TOKEN } from '@test/builders/checkout.builder';
import { checkoutAt } from '@test/builders/state.builder';
import {
  persistedCheckoutSchema,
  restoreCheckout,
  toPersistedCheckout,
} from './checkout.persistence';

const SELECTION = { productId: 'p-1', quantity: 2 };

describe('checkout persistence', () => {
  it('keeps the step, the selection and the delivery but never the card token', () => {
    const state = checkoutAt(CheckoutStep.SUMMARY, {
      selection: SELECTION,
      delivery: aDelivery(),
      payment: { token: CARD_TOKEN, card: A_CARD_SUMMARY },
    });

    const persisted = toPersistedCheckout(state);

    expect(persisted).toEqual({
      step: CheckoutStep.SUMMARY,
      selection: SELECTION,
      delivery: aDelivery(),
    });
    expect(JSON.stringify(persisted)).not.toContain(CARD_TOKEN);
  });

  it('validates what it reads back', () => {
    expect(persistedCheckoutSchema.safeParse({ step: 'HACKED' }).success).toBe(false);
  });

  it.each([
    [CheckoutStep.SUMMARY, SELECTION, CheckoutStep.PAYMENT],
    [CheckoutStep.PAYMENT, SELECTION, CheckoutStep.PAYMENT],
    [CheckoutStep.PAYMENT, null, CheckoutStep.PRODUCT],
    [CheckoutStep.RESULT, null, CheckoutStep.RESULT],
  ])('resumes %s with selection %o at %s', (step, selection, expected) => {
    const restored = restoreCheckout({ step, selection, delivery: aDelivery() });

    expect(restored.step).toBe(expected);
    expect(restored.payment).toBeNull();
    expect(restored.delivery).toEqual(aDelivery());
  });
});
