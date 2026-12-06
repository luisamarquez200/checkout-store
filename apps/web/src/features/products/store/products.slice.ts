import {
  createAsyncThunk,
  createEntityAdapter,
  createSelector,
  createSlice,
  type EntityState,
} from '@reduxjs/toolkit';
import type { HttpError } from '@/shared/lib/http-client';
import type { Product } from '@/features/products/domain/product';
import type { ProductsApi } from '@/features/products/api/products.api';
import { LoadStatus } from '@/shared/lib/load-status';

export interface ProductsState extends EntityState<Product, string> {
  status: LoadStatus;
  error: HttpError | null;
}

export interface ProductsRootState {
  products: ProductsState;
}

interface ProductsThunkConfig {
  state: ProductsRootState;
  extra: { productsApi: ProductsApi };
  rejectValue: HttpError;
}

const productsAdapter = createEntityAdapter<Product>();

export const initialProductsState: ProductsState = productsAdapter.getInitialState({
  status: LoadStatus.IDLE,
  error: null,
});

/** Always refetches (the stock changes after each purchase) unless a request is in flight. */
export const fetchProducts = createAsyncThunk<Product[], undefined, ProductsThunkConfig>(
  'products/fetch',
  async (_arg, { extra, rejectWithValue }) => {
    const result = await extra.productsApi.list();
    return result.ok ? result.value : rejectWithValue(result.error);
  },
  { condition: (_arg, { getState }) => getState().products.status !== LoadStatus.LOADING },
);

export const productsSlice = createSlice({
  name: 'products',
  initialState: initialProductsState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchProducts.pending, (state) => {
        state.status = LoadStatus.LOADING;
        state.error = null;
      })
      .addCase(fetchProducts.fulfilled, (state, action) => {
        state.status = LoadStatus.SUCCEEDED;
        productsAdapter.setAll(state, action.payload);
      })
      .addCase(fetchProducts.rejected, (state, action) => {
        state.status = LoadStatus.FAILED;
        state.error = action.payload ?? null;
      });
  },
});

const adapterSelectors = productsAdapter.getSelectors<ProductsRootState>((state) => state.products);

export const selectProducts = adapterSelectors.selectAll;
export const selectProductById = adapterSelectors.selectById;
export const selectProductsStatus = (state: ProductsRootState) => state.products.status;
export const selectProductsError = (state: ProductsRootState) => state.products.error;

export const selectHasProductsToShow = createSelector(
  [selectProducts, selectProductsStatus],
  (products, status) => products.length > 0 || status === LoadStatus.SUCCEEDED,
);
