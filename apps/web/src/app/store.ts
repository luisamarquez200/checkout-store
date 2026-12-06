import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { checkoutSlice, type CheckoutServices } from '@/features/checkout';
import { productsSlice, type ProductsApi } from '@/features/products';
import { transactionSlice, type TransactionServices } from '@/features/transaction';
import type { SafeStorage } from '@/shared/lib/safe-storage';
import { createSessionPersistence } from './session-persistence';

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

export interface AppStoreOptions {
  preloadedState?: Partial<RootState>;
  /** Where the session survives reloads; omitted, the store lives only in memory. */
  persistTo?: SafeStorage;
}

export const createAppStore = (
  services: AppServices,
  { preloadedState, persistTo }: AppStoreOptions = {},
) =>
  configureStore({
    reducer: rootReducer,
    preloadedState,
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({ thunk: { extraArgument: services } }).prepend(
        createSessionPersistence(persistTo),
      ),
  });

export type AppStore = ReturnType<typeof createAppStore>;
export type AppDispatch = AppStore['dispatch'];
