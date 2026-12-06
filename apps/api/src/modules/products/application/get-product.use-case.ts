import { type InfrastructureError, type NotFoundError, notFound } from '@shared/domain-error';
import { err, ok, type Result } from '@shared/result';
import type { Product } from '@modules/products/domain/product.entity';
import type { ProductRepositoryPort } from '@modules/products/domain/product-repository.port';

export class GetProductUseCase {
  constructor(private readonly products: ProductRepositoryPort) {}

  async execute(id: string): Promise<Result<Product, NotFoundError | InfrastructureError>> {
    const found = await this.products.findById(id);
    if (!found.ok) return found;
    if (!found.value) return err(notFound('Product', id));
    return ok(found.value);
  }
}
