import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { checkoutSlice, type CheckoutServices } from '@/features/checkout';
import { productsSlice, type ProductsApi } from '@/features/products';

/** Adapters the thunks receive through `extra`, so tests swap them for fakes. */
export interface AppServices extends CheckoutServices {
  productsApi: ProductsApi;
}

const rootReducer = combineReducers({
  [productsSlice.name]: productsSlice.reducer,
  [checkoutSlice.name]: checkoutSlice.reducer,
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
