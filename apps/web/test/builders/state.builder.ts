import { CheckoutStep, checkoutSlice, type CheckoutState } from '@/features/checkout';
import { fetchProducts, type Product, productsSlice } from '@/features/products';
import type { RootState } from '@/app/store';
import { A_CARD_SUMMARY, aDelivery, CARD_TOKEN } from './checkout.builder';

export const productsLoaded = (products: Product[]): RootState['products'] =>
  productsSlice.reducer(undefined, fetchProducts.fulfilled(products, 'test-request', undefined));

export const checkoutAt = (
  step: CheckoutStep,
  overrides: Partial<CheckoutState> = {},
): CheckoutState => ({ ...checkoutSlice.getInitialState(), step, ...overrides });

/** A checkout that reached the summary: product chosen, delivery filled and card tokenized. */
export const checkoutAtSummary = (productId: string, quantity = 1): CheckoutState =>
  checkoutAt(CheckoutStep.SUMMARY, {
    selection: { productId, quantity },
    delivery: aDelivery(),
    payment: { token: CARD_TOKEN, card: A_CARD_SUMMARY },
  });
