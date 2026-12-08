import {
  createAsyncThunk,
  createSlice,
  type PayloadAction,
  type ThunkAction,
  type UnknownAction,
} from '@reduxjs/toolkit';
import type { CheckoutOrder } from '@/features/checkout';
import type { HttpError } from '@/shared/lib/http-client';
import { LoadStatus } from '@/shared/lib/load-status';
import type { TransactionsApi } from '@/features/transaction/api/transactions.api';
import type { Transaction } from '@/features/transaction/domain/transaction';

export interface TransactionState {
  current: Transaction | null;
  payment: { status: LoadStatus; error: HttpError | null };
  polling: { status: LoadStatus; attempts: number };
}

export interface TransactionRootState {
  transaction: TransactionState;
}

export interface TransactionServices {
  transactionsApi: TransactionsApi;
}

export const initialTransactionState: TransactionState = {
  current: null,
  payment: { status: LoadStatus.IDLE, error: null },
  polling: { status: LoadStatus.IDLE, attempts: 0 },
};

type TransactionThunk<R> = ThunkAction<R, TransactionRootState, TransactionServices, UnknownAction>;

export const refreshTransaction = createAsyncThunk<
  Transaction,
  string,
  { state: TransactionRootState; extra: TransactionServices; rejectValue: HttpError }
>(
  'transaction/refresh',
  async (id, { extra, rejectWithValue }) => {
    const result = await extra.transactionsApi.get(id);
    return result.ok ? result.value : rejectWithValue(result.error);
  },
  {
    condition: (_id, { getState }) => getState().transaction.polling.status !== LoadStatus.LOADING,
  },
);

export const transactionSlice = createSlice({
  name: 'transaction',
  initialState: initialTransactionState,
  reducers: {
    paymentStarted(state) {
      state.payment = { status: LoadStatus.LOADING, error: null };
    },
    transactionCreated(state, action: PayloadAction<Transaction>) {
      state.current = action.payload;
      state.payment = { status: LoadStatus.SUCCEEDED, error: null };
      state.polling = initialTransactionState.polling;
    },
    paymentFailed(state, action: PayloadAction<HttpError>) {
      state.payment = { status: LoadStatus.FAILED, error: action.payload };
    },
    pollingRestarted(state) {
      state.polling = initialTransactionState.polling;
    },
    transactionCleared() {
      return initialTransactionState;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(refreshTransaction.pending, (state) => {
        state.polling.status = LoadStatus.LOADING;
      })
      .addCase(refreshTransaction.fulfilled, (state, action) => {
        state.current = action.payload;
        state.polling = { status: LoadStatus.SUCCEEDED, attempts: state.polling.attempts + 1 };
      })
      .addCase(refreshTransaction.rejected, (state) => {
        state.polling = { status: LoadStatus.FAILED, attempts: state.polling.attempts + 1 };
      });
  },
});

export const {
  paymentStarted,
  transactionCreated,
  paymentFailed,
  pollingRestarted,
  transactionCleared,
} = transactionSlice.actions;

/**
 * Plain thunk so the order (card token included) never lands in `meta.arg` of an action.
 * Ignores a second call while one is in flight: a double click charges once.
 * Resolves with true when the backend created the transaction.
 */
export const payOrder =
  (order: CheckoutOrder): TransactionThunk<Promise<boolean>> =>
  async (dispatch, getState, { transactionsApi }) => {
    if (getState().transaction.payment.status === LoadStatus.LOADING) return false;
    dispatch(paymentStarted());
    const result = await transactionsApi.create(order);
    if (!result.ok) {
      dispatch(paymentFailed(result.error));
      return false;
    }
    dispatch(transactionCreated(result.value));
    return true;
  };

export const selectTransaction = (state: TransactionRootState) => state.transaction.current;
export const selectPayment = (state: TransactionRootState) => state.transaction.payment;
export const selectPolling = (state: TransactionRootState) => state.transaction.polling;
