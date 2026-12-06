import { act, screen } from '@testing-library/react';
import { createSafeStorage } from '@/shared/lib/safe-storage';
import { ok } from '@/shared/lib/result';
import { type CheckoutOrder, CheckoutStep, checkoutSlice } from '@/features/checkout';
import { payOrder, TransactionStatus } from '@/features/transaction';
import { aDelivery, A_CARD_SUMMARY, CARD_TOKEN } from '@test/builders/checkout.builder';
import { aProduct, PRODUCT_ID } from '@test/builders/product.builder';
import { checkoutAt } from '@test/builders/state.builder';
import { aTransaction } from '@test/builders/transaction.builder';
import { FakeProductsApi } from '@test/fakes/fake-products-api';
import { FakeTransactionsApi } from '@test/fakes/fake-transactions-api';
import { fakeServices, renderWithStore } from '@test/support/render-with-store';
import { App } from './app';
import { loadSession, SESSION_KEY } from './session-persistence';
import { createAppStore } from './store';

const storage = createSafeStorage(window.localStorage);
const SELECTION = { productId: PRODUCT_ID, quantity: 1 };

const ORDER: CheckoutOrder = {
  productId: PRODUCT_ID,
  quantity: 1,
  customer: { fullName: 'Ana Gómez', email: 'ana@example.com', phone: '3001234567' },
  deliveryAddress: { addressLine: 'Calle 10 # 20-30', city: 'Medellín', region: 'Antioquia' },
  payment: {
    cardToken: CARD_TOKEN,
    acceptanceToken: 'a',
    personalDataAuthToken: 'b',
    installments: 1,
    card: A_CARD_SUMMARY,
  },
};

/** A store as main.tsx builds it: restored from storage and persisting to it. */
const reloadStore = (services = fakeServices()) =>
  createAppStore(services, { preloadedState: loadSession(storage), persistTo: storage });

const stored = () => window.localStorage.getItem(SESSION_KEY) ?? '';

describe('session persistence', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('starts fresh without a stored session', () => {
    expect(loadSession(storage)).toBeUndefined();
  });

  it('discards a tampered session', () => {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify({ checkout: { step: 'PAID' } }));

    expect(loadSession(storage)).toBeUndefined();
  });

  it('stores the checkout but never the card token', () => {
    const store = reloadStore();

    store.dispatch(checkoutSlice.actions.checkoutStarted(SELECTION));
    store.dispatch(checkoutSlice.actions.paymentDetailsSubmitted(aDelivery()));
    store.dispatch(
      checkoutSlice.actions.cardTokenized({ token: CARD_TOKEN, card: A_CARD_SUMMARY }),
    );

    expect(stored()).toContain('"step":"SUMMARY"');
    expect(stored()).toContain('Calle 10 # 20-30');
    expect(stored()).not.toContain(CARD_TOKEN);
  });

  it('asks for the card again when reloading at the summary', () => {
    const first = reloadStore();
    first.dispatch(checkoutSlice.actions.checkoutStarted(SELECTION));
    first.dispatch(checkoutSlice.actions.paymentDetailsSubmitted(aDelivery()));
    first.dispatch(
      checkoutSlice.actions.cardTokenized({ token: CARD_TOKEN, card: A_CARD_SUMMARY }),
    );

    const { checkout } = reloadStore().getState();

    expect(checkout.step).toBe(CheckoutStep.PAYMENT);
    expect(checkout.delivery).toEqual(aDelivery());
    expect(checkout.payment).toBeNull();
  });

  it('keeps the created transaction to show its result after a reload', async () => {
    const first = reloadStore();
    first.dispatch(checkoutSlice.actions.checkoutStarted(SELECTION));
    await first.dispatch(payOrder(ORDER));
    first.dispatch(checkoutSlice.actions.resultShown());

    const { checkout, transaction } = reloadStore().getState();

    expect(checkout.step).toBe(CheckoutStep.RESULT);
    expect(transaction.current?.status).toBe(TransactionStatus.PENDING);
    expect(stored()).not.toContain(CARD_TOKEN);
  });

  it('goes back to the catalog when a result has no transaction', () => {
    storage.write(SESSION_KEY, {
      checkout: { step: CheckoutStep.RESULT, selection: SELECTION, delivery: null },
      transaction: { current: null },
    });

    expect(loadSession(storage)?.checkout.step).toBe(CheckoutStep.PRODUCT);
  });

  it('clears the session once the purchase is finished', () => {
    const store = reloadStore();
    store.dispatch(checkoutSlice.actions.checkoutStarted(SELECTION));
    expect(stored()).not.toBe('');

    store.dispatch(checkoutSlice.actions.checkoutCancelled());

    expect(window.localStorage.getItem(SESSION_KEY)).toBeNull();
  });

  it('keeps polling a pending transaction after a reload', async () => {
    jest.useFakeTimers();
    storage.write(SESSION_KEY, {
      checkout: checkoutAtResult(),
      transaction: { current: aTransaction().build() },
    });
    const transactionsApi = new FakeTransactionsApi().answerGetWith(
      ok(aTransaction().withStatus(TransactionStatus.APPROVED).build()),
    );

    renderWithStore(<App />, {
      services: { transactionsApi, productsApi: new FakeProductsApi([aProduct().build()]) },
      preloadedState: loadSession(storage),
      persistTo: storage,
    });
    expect(
      screen.getByRole('heading', { name: 'Estamos confirmando tu pago' }),
    ).toBeInTheDocument();

    await act(async () => {
      await jest.advanceTimersByTimeAsync(3_000);
    });

    expect(screen.getByRole('heading', { name: '¡Pago aprobado!' })).toBeInTheDocument();
    jest.useRealTimers();
  });
});

function checkoutAtResult() {
  const { step, selection, delivery } = checkoutAt(CheckoutStep.RESULT, {
    selection: SELECTION,
    delivery: aDelivery(),
  });
  return { step, selection, delivery };
}
