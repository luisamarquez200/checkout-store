import type { Product } from '@modules/products/domain/product.entity';
import type { ProductResponse } from './product-response.dto';

export const toProductResponse = (product: Product): ProductResponse => ({
  id: product.id,
  name: product.name,
  description: product.description,
  priceInCents: product.price.amountInCents,
  currency: product.price.currency,
  stock: product.stock,
  imageUrl: product.imageUrl,
});
