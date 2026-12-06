import { configureStore } from '@reduxjs/toolkit';
import { HttpErrorKind } from '@/shared/lib/http-client';
import { err, ok } from '@/shared/lib/result';
import { aProduct } from '@test/builders/product.builder';
import { FakeProductsApi } from '@test/fakes/fake-products-api';
import { LoadStatus } from '@/shared/lib/load-status';
import {
  fetchProducts,
  productsSlice,
  selectHasProductsToShow,
  selectProductById,
  selectProducts,
  selectProductsError,
  selectProductsStatus,
} from './products.slice';

const setup = (productsApi = new FakeProductsApi()) => {
  const store = configureStore({
    reducer: { products: productsSlice.reducer },
    middleware: (getDefault) => getDefault({ thunk: { extraArgument: { productsApi } } }),
  });
  return { store, productsApi };
};

describe('products slice', () => {
  it('starts idle and empty', () => {
    const { store } = setup();

    expect(selectProductsStatus(store.getState())).toBe(LoadStatus.IDLE);
    expect(selectHasProductsToShow(store.getState())).toBe(false);
  });

  it('loads the products', async () => {
    const product = aProduct().withStock(3).build();
    const { store } = setup(new FakeProductsApi([product]));

    await store.dispatch(fetchProducts());

    expect(selectProducts(store.getState())).toEqual([product]);
    expect(selectProductById(store.getState(), product.id)).toEqual(product);
    expect(selectProductsStatus(store.getState())).toBe(LoadStatus.SUCCEEDED);
    expect(selectHasProductsToShow(store.getState())).toBe(true);
  });

  it('keeps the error when loading fails', async () => {
    const productsApi = new FakeProductsApi();
    productsApi.answerWith(err({ kind: HttpErrorKind.NETWORK, messages: [] }));
    const { store } = setup(productsApi);

    await store.dispatch(fetchProducts());

    expect(selectProductsStatus(store.getState())).toBe(LoadStatus.FAILED);
    expect(selectProductsError(store.getState())).toEqual({
      kind: HttpErrorKind.NETWORK,
      messages: [],
    });
  });

  it('does not start a second request while one is in flight', async () => {
    const { store, productsApi } = setup();
    const list = jest.spyOn(productsApi, 'list');

    await Promise.all([store.dispatch(fetchProducts()), store.dispatch(fetchProducts())]);

    expect(list).toHaveBeenCalledTimes(1);
  });

  it('refreshes the stock on every new load', async () => {
    const productsApi = new FakeProductsApi([aProduct().withStock(5).build()]);
    const { store } = setup(productsApi);
    await store.dispatch(fetchProducts());

    productsApi.answerWith(ok([aProduct().withStock(4).build()]));
    await store.dispatch(fetchProducts());

    expect(selectProducts(store.getState())[0]?.stock).toBe(4);
  });
});
