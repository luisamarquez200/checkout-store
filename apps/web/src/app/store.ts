import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { checkoutSlice, type CheckoutServices } from '@/features/checkout';
import { productsSlice, type ProductsApi } from '@/features/products';
import { transactionSlice, type TransactionServices } from '@/features/transaction';

/** Adapters the thunks receive through `extra`, so tests swap them for fakes. */
export interface AppServices extends CheckoutServices, TransactionServices {
  productsApi: ProductsApi;
}

const rootReducer = combineReducers({
  [productsSlice.name]: productsSlice.reducer,
  [checkoutSlice.name]: checkoutSlice.reducer,
  [transactionSlice.name]: transactionSlice.reducer,
});

export type RootState = ReturnType<typeof rootReducer>;

export const createAppStore = (services: AppServices, preloadedState?: Partial<RootState>) =>
  configureStore({
    reducer: rootReducer,
    preloadedState,
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({ thunk: { extraArgument: services } }),
  });

export type AppStore = ReturnType<typeof createAppStore>;
export type AppDispatch = AppStore['dispatch'];
