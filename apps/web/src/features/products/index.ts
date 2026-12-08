export type { Product } from './domain/product';
export { createProductsApi, type ProductsApi } from './api/products.api';
export {
  fetchProducts,
  productsSlice,
  selectProductById,
  type ProductsRootState,
} from './store/products.slice';
export { ProductPage, type PurchaseSelection } from './pages/product-page';
