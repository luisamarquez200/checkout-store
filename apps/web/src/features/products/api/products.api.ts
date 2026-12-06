import { z } from 'zod';
import type { HttpClient, HttpResult } from '@/shared/lib/http-client';
import type { Product } from '@/features/products/domain/product';
import { productSchema } from './product.schema';

export interface ProductsApi {
  list(): HttpResult<Product[]>;
}

export const createProductsApi = (http: HttpClient): ProductsApi => ({
  list: () => http.get('/products', z.array(productSchema)),
});
