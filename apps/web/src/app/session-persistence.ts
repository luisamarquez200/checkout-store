import { createListenerMiddleware } from '@reduxjs/toolkit';
import { z } from 'zod';
import {
  CheckoutStep,
  persistedCheckoutSchema,
  restoreCheckout,
  toPersistedCheckout,
} from '@/features/checkout';
import {
  persistedTransactionSchema,
  restoreTransaction,
  toPersistedTransaction,
} from '@/features/transaction';
import type { SafeStorage } from '@/shared/lib/safe-storage';
import type { RootState } from './store';

/** Versioned so a future shape change discards old sessions instead of misreading them. */
export const SESSION_KEY = 'checkout-store:session:v1';

const sessionSchema = z.object({
  checkout: persistedCheckoutSchema,
  transaction: persistedTransactionSchema,
});

type RestoredSession = Pick<RootState, 'checkout' | 'transaction'>;

/** Rebuilds the checkout after a reload; anything invalid or inconsistent starts over. */
export const loadSession = (storage: SafeStorage): RestoredSession | undefined => {
  const session = storage.read(SESSION_KEY, sessionSchema);
  if (!session) return undefined;

  const checkout = restoreCheckout(session.checkout);
  const transaction = restoreTransaction(session.transaction);
  const hasResult = checkout.step !== CheckoutStep.RESULT || transaction.current !== null;
  return {
    checkout: hasResult ? checkout : { ...checkout, step: CheckoutStep.PRODUCT },
    transaction,
  };
};

const isIdle = ({ checkout, transaction }: RootState): boolean =>
  checkout.step === CheckoutStep.PRODUCT && !checkout.selection && !transaction.current;

/**
 * Writes the non-sensitive part of the checkout whenever it changes; the features decide what
 * that part is (never card data nor the card token). A finished purchase clears the session.
 */
export const createSessionPersistence = (storage?: SafeStorage) => {
  const listener = createListenerMiddleware<RootState>();
  if (!storage) return listener.middleware;

  listener.startListening({
    predicate: (_action, current, previous) =>
      current.checkout !== previous.checkout ||
      current.transaction.current !== previous.transaction.current,
    effect: (_action, api) => {
      const state = api.getState();
      if (isIdle(state)) {
        storage.remove(SESSION_KEY);
        return;
      }
      storage.write(SESSION_KEY, {
        checkout: toPersistedCheckout(state.checkout),
        transaction: toPersistedTransaction(state.transaction),
      });
    },
  });

  return listener.middleware;
};
