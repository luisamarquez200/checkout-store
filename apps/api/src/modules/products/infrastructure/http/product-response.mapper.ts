import type { Product } from '@modules/products/domain/product.entity';
import type { ProductResponseDto } from './product-response.dto';

export const toProductResponse = (product: Product): ProductResponseDto => ({
  id: product.id,
  name: product.name,
  description: product.description,
  priceInCents: product.price.amountInCents,
  currency: product.price.currency,
  stock: product.stock,
  imageUrl: product.imageUrl,
});
