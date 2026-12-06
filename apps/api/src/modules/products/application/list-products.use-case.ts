import type { InfrastructureError } from '@shared/domain-error';
import type { Result } from '@shared/result';
import type { Product } from '@modules/products/domain/product.entity';
import type { ProductRepositoryPort } from '@modules/products/domain/product-repository.port';

export class ListProductsUseCase {
  constructor(private readonly products: ProductRepositoryPort) {}

  execute(): Promise<Result<Product[], InfrastructureError>> {
    return this.products.findAll();
  }
}
