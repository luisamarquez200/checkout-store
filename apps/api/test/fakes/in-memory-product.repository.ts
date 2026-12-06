import { Product } from '@modules/products/domain/product.entity';
import type { ProductRepositoryPort } from '@modules/products/domain/product-repository.port';
import type { InfrastructureError } from '@shared/domain-error';
import { ok, type Result } from '@shared/result';
import { unwrap } from '@test/support/unwrap';

export class InMemoryProductRepository implements ProductRepositoryPort {
  private readonly products = new Map<string, Product>();

  constructor(products: Product[] = []) {
    products.forEach((product) => this.products.set(product.id, product));
  }

  findAll(): Promise<Result<Product[], InfrastructureError>> {
    return Promise.resolve(ok([...this.products.values()]));
  }

  findById(id: string): Promise<Result<Product | null, InfrastructureError>> {
    return Promise.resolve(ok(this.products.get(id) ?? null));
  }

  stockOf(id: string): number | undefined {
    return this.products.get(id)?.stock;
  }

  /** Mirrors the conditional decrement of the real store: false when stock is short. */
  decrementStock(id: string, quantity: number): boolean {
    const product = this.products.get(id);
    if (!product || product.stock < quantity) return false;
    const { name, description, price, imageUrl } = product;
    const stock = product.stock - quantity;
    const updated = Product.create({ id, name, description, price, stock, imageUrl });
    this.products.set(id, unwrap(updated));
    return true;
  }
}
