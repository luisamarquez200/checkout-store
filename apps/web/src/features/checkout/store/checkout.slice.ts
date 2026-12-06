import {
  createAsyncThunk,
  createSlice,
  type PayloadAction,
  type ThunkAction,
  type UnknownAction,
} from '@reduxjs/toolkit';
import type { HttpError } from '@/shared/lib/http-client';
import type { PurchaseSelection } from '@/features/products';
import { LoadStatus } from '@/shared/lib/load-status';
import type { AcceptanceTokens } from '@/features/checkout/domain/acceptance-tokens';
import type { CheckoutApi } from '@/features/checkout/api/checkout.api';
import type { CardTokenizer } from '@/features/checkout/api/card-tokenizer.api';
import { CheckoutStep } from '@/features/checkout/domain/checkout-step';
import type { DeliveryFormValues } from '@/features/checkout/domain/delivery-validation';
import type { CardSummary, PreparedCard } from '@/features/checkout/domain/prepared-card';

/** Card token: kept in memory only and never persisted (the listener skips it). */
export interface PaymentMethod {
  token: string;
  card: CardSummary;
}

export interface CheckoutState {
  step: CheckoutStep;
  selection: PurchaseSelection | null;
  delivery: DeliveryFormValues | null;
  payment: PaymentMethod | null;
  tokenization: { status: LoadStatus; error: HttpError | null };
  acceptance: { status: LoadStatus; tokens: AcceptanceTokens | null };
}

export interface CheckoutRootState {
  checkout: CheckoutState;
}

export interface CheckoutServices {
  checkoutApi: CheckoutApi;
  cardTokenizer: CardTokenizer;
}

export const initialCheckoutState: CheckoutState = {
  step: CheckoutStep.PRODUCT,
  selection: null,
  delivery: null,
  payment: null,
  tokenization: { status: LoadStatus.IDLE, error: null },
  acceptance: { status: LoadStatus.IDLE, tokens: null },
};

/** Contracts may change between visits, so they are fetched once per session. */
export const loadAcceptanceTokens = createAsyncThunk<
  AcceptanceTokens,
  undefined,
  { state: CheckoutRootState; extra: CheckoutServices; rejectValue: HttpError }
>(
  'checkout/loadAcceptanceTokens',
  async (_arg, { extra, rejectWithValue }) => {
    const result = await extra.checkoutApi.getAcceptanceTokens();
    return result.ok ? result.value : rejectWithValue(result.error);
  },
  {
    condition: (_arg, { getState }) => {
      const { status } = getState().checkout.acceptance;
      return status === LoadStatus.IDLE || status === LoadStatus.FAILED;
    },
  },
);

export const checkoutSlice = createSlice({
  name: 'checkout',
  initialState: initialCheckoutState,
  reducers: {
    checkoutStarted(state, action: PayloadAction<PurchaseSelection>) {
      state.selection = action.payload;
      state.payment = null;
      state.tokenization = initialCheckoutState.tokenization;
      state.step = CheckoutStep.PAYMENT;
    },
    checkoutCancelled(state) {
      state.step = CheckoutStep.PRODUCT;
      state.selection = null;
      state.payment = null;
    },
    paymentEditRequested(state) {
      state.step = CheckoutStep.PAYMENT;
    },
    paymentDetailsSubmitted(state, action: PayloadAction<DeliveryFormValues>) {
      state.delivery = action.payload;
      state.tokenization = { status: LoadStatus.LOADING, error: null };
    },
    cardTokenized(state, action: PayloadAction<PaymentMethod>) {
      state.payment = action.payload;
      state.tokenization = { status: LoadStatus.SUCCEEDED, error: null };
      state.step = CheckoutStep.SUMMARY;
    },
    cardTokenizationFailed(state, action: PayloadAction<HttpError>) {
      state.tokenization = { status: LoadStatus.FAILED, error: action.payload };
    },
    resultShown(state) {
      state.step = CheckoutStep.RESULT;
      state.payment = null;
    },
    checkoutFinished(state) {
      state.step = CheckoutStep.PRODUCT;
      state.selection = null;
      state.payment = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadAcceptanceTokens.pending, (state) => {
        state.acceptance.status = LoadStatus.LOADING;
      })
      .addCase(loadAcceptanceTokens.fulfilled, (state, action) => {
        state.acceptance = { status: LoadStatus.SUCCEEDED, tokens: action.payload };
      })
      .addCase(loadAcceptanceTokens.rejected, (state) => {
        state.acceptance.status = LoadStatus.FAILED;
      });
  },
});

export const {
  checkoutStarted,
  checkoutCancelled,
  paymentEditRequested,
  paymentDetailsSubmitted,
  cardTokenized,
  cardTokenizationFailed,
  resultShown,
  checkoutFinished,
} = checkoutSlice.actions;

type CheckoutThunk<R> = ThunkAction<R, CheckoutRootState, CheckoutServices, UnknownAction>;

/**
 * A plain thunk on purpose: createAsyncThunk copies its argument into `meta.arg` of every action,
 * which would expose the card number and CVC to middleware and devtools. Here only the token and
 * the card summary ever reach the store.
 */
export const submitPaymentDetails =
  ({ card, summary }: PreparedCard, delivery: DeliveryFormValues): CheckoutThunk<Promise<void>> =>
  async (dispatch, _getState, { cardTokenizer }) => {
    dispatch(paymentDetailsSubmitted(delivery));
    const result = await cardTokenizer.tokenize(card);
    if (!result.ok) {
      dispatch(cardTokenizationFailed(result.error));
      return;
    }
    dispatch(cardTokenized({ token: result.value, card: summary }));
  };

export const selectCheckoutStep = (state: CheckoutRootState) => state.checkout.step;
export const selectSelection = (state: CheckoutRootState) => state.checkout.selection;
export const selectDelivery = (state: CheckoutRootState) => state.checkout.delivery;
export const selectPaymentMethod = (state: CheckoutRootState) => state.checkout.payment;
export const selectTokenization = (state: CheckoutRootState) => state.checkout.tokenization;
export const selectAcceptance = (state: CheckoutRootState) => state.checkout.acceptance;
