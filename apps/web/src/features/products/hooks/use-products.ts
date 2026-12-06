import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import {
  fetchProducts,
  selectHasProductsToShow,
  selectProducts,
  selectProductsStatus,
} from '@/features/products/store/products.slice';
import { LoadStatus } from '@/features/products/store/load-status';

/** Loads the catalog on mount (fresh stock every time the page shows) and exposes a retry. */
export function useProducts() {
  const dispatch = useAppDispatch();
  const products = useAppSelector(selectProducts);
  const status = useAppSelector(selectProductsStatus);
  const hasProductsToShow = useAppSelector(selectHasProductsToShow);

  useEffect(() => {
    void dispatch(fetchProducts());
  }, [dispatch]);

  const retry = () => {
    void dispatch(fetchProducts());
  };

  return {
    products,
    isLoading: status === LoadStatus.LOADING && !hasProductsToShow,
    hasFailed: status === LoadStatus.FAILED && !hasProductsToShow,
    retry,
  };
}
