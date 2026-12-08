import { configureStore, type Middleware } from '@reduxjs/toolkit';
import { HttpErrorKind } from '@/shared/lib/http-client';
import { LoadStatus } from '@/shared/lib/load-status';
import { err } from '@/shared/lib/result';
import { CheckoutStep } from '@/features/checkout/domain/checkout-step';
import {
  A_CARD_SUMMARY,
  A_CARD_TO_TOKENIZE,
  ACCEPTANCE_TOKENS,
  aDelivery,
  CARD_TOKEN,
} from '@test/builders/checkout.builder';
import { FakeCardTokenizer } from '@test/fakes/fake-card-tokenizer';
import { FakeCheckoutApi } from '@test/fakes/fake-checkout-api';
import {
  checkoutCancelled,
  checkoutFinished,
  checkoutSlice,
  checkoutStarted,
  loadAcceptanceTokens,
  paymentEditRequested,
  resultShown,
  selectAcceptance,
  selectCheckoutStep,
  selectDelivery,
  selectPaymentMethod,
  selectSelection,
  selectTokenization,
  submitPaymentDetails,
} from './checkout.slice';

const SELECTION = { productId: 'p-1', quantity: 2 };
const PREPARED = { card: A_CARD_TO_TOKENIZE, summary: A_CARD_SUMMARY };
const NETWORK_ERROR = { kind: HttpErrorKind.NETWORK, messages: [] };

const setup = () => {
  const checkoutApi = new FakeCheckoutApi();
  const cardTokenizer = new FakeCardTokenizer();
  const actions: unknown[] = [];
  const recordActions: Middleware = () => (next) => (action) => {
    actions.push(action);
    return next(action);
  };
  const store = configureStore({
    reducer: { checkout: checkoutSlice.reducer },
    middleware: (getDefault) =>
      getDefault({ thunk: { extraArgument: { checkoutApi, cardTokenizer } } }).concat(
        recordActions,
      ),
  });
  return { store, checkoutApi, cardTokenizer, actions };
};

describe('checkout slice', () => {
  it('opens the payment step for the chosen product', () => {
    const { store } = setup();

    store.dispatch(checkoutStarted(SELECTION));

    expect(selectCheckoutStep(store.getState())).toBe(CheckoutStep.PAYMENT);
    expect(selectSelection(store.getState())).toEqual(SELECTION);
  });

  it('goes back to the product when cancelled', () => {
    const { store } = setup();
    store.dispatch(checkoutStarted(SELECTION));

    store.dispatch(checkoutCancelled());

    expect(selectCheckoutStep(store.getState())).toBe(CheckoutStep.PRODUCT);
    expect(selectSelection(store.getState())).toBeNull();
  });

  describe('submitPaymentDetails', () => {
    it('keeps the delivery, the token and the card summary and shows the summary', async () => {
      const { store, cardTokenizer } = setup();
      store.dispatch(checkoutStarted(SELECTION));

      await store.dispatch(submitPaymentDetails(PREPARED, aDelivery()));

      expect(cardTokenizer.cards).toEqual([A_CARD_TO_TOKENIZE]);
      expect(selectPaymentMethod(store.getState())).toEqual({
        token: CARD_TOKEN,
        card: A_CARD_SUMMARY,
      });
      expect(selectDelivery(store.getState())).toEqual(aDelivery());
      expect(selectCheckoutStep(store.getState())).toBe(CheckoutStep.SUMMARY);
    });

    it('never puts the card number or the CVC in an action', async () => {
      const { store, actions } = setup();

      await store.dispatch(submitPaymentDetails(PREPARED, aDelivery()));

      const dispatched = JSON.stringify(actions);
      expect(dispatched).not.toContain(A_CARD_TO_TOKENIZE.number);
      expect(dispatched).not.toContain('"cvc"');
    });

    it('stays on the payment step when tokenizing fails', async () => {
      const { store, cardTokenizer } = setup();
      store.dispatch(checkoutStarted(SELECTION));
      cardTokenizer.answerWith(err(NETWORK_ERROR));

      await store.dispatch(submitPaymentDetails(PREPARED, aDelivery()));

      expect(selectTokenization(store.getState())).toEqual({
        status: LoadStatus.FAILED,
        error: NETWORK_ERROR,
      });
      expect(selectCheckoutStep(store.getState())).toBe(CheckoutStep.PAYMENT);
    });
  });

  it('lets the shopper edit the payment from the summary', async () => {
    const { store } = setup();
    await store.dispatch(submitPaymentDetails(PREPARED, aDelivery()));

    store.dispatch(paymentEditRequested());

    expect(selectCheckoutStep(store.getState())).toBe(CheckoutStep.PAYMENT);
  });

  it('forgets the token once the result is shown and returns to the product at the end', async () => {
    const { store } = setup();
    await store.dispatch(submitPaymentDetails(PREPARED, aDelivery()));

    store.dispatch(resultShown());
    expect(selectCheckoutStep(store.getState())).toBe(CheckoutStep.RESULT);
    expect(selectPaymentMethod(store.getState())).toBeNull();

    store.dispatch(checkoutFinished());
    expect(selectCheckoutStep(store.getState())).toBe(CheckoutStep.PRODUCT);
  });

  describe('loadAcceptanceTokens', () => {
    it('loads the contracts once', async () => {
      const { store, checkoutApi } = setup();

      await store.dispatch(loadAcceptanceTokens());
      await store.dispatch(loadAcceptanceTokens());

      expect(selectAcceptance(store.getState())).toEqual({
        status: LoadStatus.SUCCEEDED,
        tokens: ACCEPTANCE_TOKENS,
      });
      expect(checkoutApi.calls).toBe(1);
    });

    it('retries after a failure', async () => {
      const { store, checkoutApi } = setup();
      checkoutApi.answerWith(err(NETWORK_ERROR));
      await store.dispatch(loadAcceptanceTokens());
      expect(selectAcceptance(store.getState()).status).toBe(LoadStatus.FAILED);

      await store.dispatch(loadAcceptanceTokens());

      expect(checkoutApi.calls).toBe(2);
    });
  });
});
