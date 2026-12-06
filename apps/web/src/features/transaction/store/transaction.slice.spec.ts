import { configureStore } from '@reduxjs/toolkit';
import { HttpErrorKind } from '@/shared/lib/http-client';
import { LoadStatus } from '@/shared/lib/load-status';
import { err, ok } from '@/shared/lib/result';
import type { CheckoutOrder } from '@/features/checkout';
import { TransactionStatus } from '@/features/transaction/domain/transaction';
import { A_CARD_SUMMARY } from '@test/builders/checkout.builder';
import { aTransaction, TRANSACTION_ID } from '@test/builders/transaction.builder';
import { FakeTransactionsApi } from '@test/fakes/fake-transactions-api';
import {
  payOrder,
  pollingRestarted,
  refreshTransaction,
  selectPayment,
  selectPolling,
  selectTransaction,
  transactionCleared,
  transactionSlice,
} from './transaction.slice';

const ORDER: CheckoutOrder = {
  productId: 'p-1',
  quantity: 1,
  customer: { fullName: 'Ana Gómez', email: 'ana@example.com', phone: '3001234567' },
  deliveryAddress: { addressLine: 'Calle 10 # 20-30', city: 'Medellín', region: 'Antioquia' },
  payment: {
    cardToken: 'tok_test_123',
    acceptanceToken: 'a',
    personalDataAuthToken: 'b',
    installments: 1,
    card: A_CARD_SUMMARY,
  },
};
const NETWORK_ERROR = { kind: HttpErrorKind.NETWORK, messages: [] };

const setup = (transactionsApi = new FakeTransactionsApi()) => {
  const store = configureStore({
    reducer: { transaction: transactionSlice.reducer },
    middleware: (getDefault) => getDefault({ thunk: { extraArgument: { transactionsApi } } }),
  });
  return { store, transactionsApi };
};

describe('transaction slice', () => {
  describe('payOrder', () => {
    it('creates the transaction and keeps it', async () => {
      const { store } = setup();

      const created = await store.dispatch(payOrder(ORDER));

      expect(created).toBe(true);
      expect(selectTransaction(store.getState())?.id).toBe(TRANSACTION_ID);
      expect(selectPayment(store.getState()).status).toBe(LoadStatus.SUCCEEDED);
    });

    it('charges once when the shopper clicks twice', async () => {
      const { store, transactionsApi } = setup();

      const results = await Promise.all([
        store.dispatch(payOrder(ORDER)),
        store.dispatch(payOrder(ORDER)),
      ]);

      expect(results).toEqual([true, false]);
      expect(transactionsApi.orders).toHaveLength(1);
    });

    it('keeps the error when the backend refuses the order', async () => {
      const { store } = setup(new FakeTransactionsApi().answerCreateWith(err(NETWORK_ERROR)));

      const created = await store.dispatch(payOrder(ORDER));

      expect(created).toBe(false);
      expect(selectPayment(store.getState())).toEqual({
        status: LoadStatus.FAILED,
        error: NETWORK_ERROR,
      });
    });
  });

  describe('refreshTransaction', () => {
    it('updates the transaction and counts the attempt', async () => {
      const approved = aTransaction().withStatus(TransactionStatus.APPROVED).build();
      const { store } = setup(new FakeTransactionsApi().answerGetWith(ok(approved)));

      await store.dispatch(refreshTransaction(TRANSACTION_ID));

      expect(selectTransaction(store.getState())).toEqual(approved);
      expect(selectPolling(store.getState())).toEqual({
        status: LoadStatus.SUCCEEDED,
        attempts: 1,
      });
    });

    it('counts failed attempts too and can start over', async () => {
      const { store } = setup(new FakeTransactionsApi().answerGetWith(err(NETWORK_ERROR)));

      await store.dispatch(refreshTransaction(TRANSACTION_ID));
      expect(selectPolling(store.getState())).toEqual({ status: LoadStatus.FAILED, attempts: 1 });

      store.dispatch(pollingRestarted());
      expect(selectPolling(store.getState()).attempts).toBe(0);
    });

    it('does not overlap requests', async () => {
      const { store, transactionsApi } = setup();

      await Promise.all([
        store.dispatch(refreshTransaction(TRANSACTION_ID)),
        store.dispatch(refreshTransaction(TRANSACTION_ID)),
      ]);

      expect(transactionsApi.polledIds).toHaveLength(1);
    });
  });

  it('forgets everything when cleared', async () => {
    const { store } = setup();
    await store.dispatch(payOrder(ORDER));

    store.dispatch(transactionCleared());

    expect(selectTransaction(store.getState())).toBeNull();
  });
});
