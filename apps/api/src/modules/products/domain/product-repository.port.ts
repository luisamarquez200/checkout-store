import type { InfrastructureError, OutOfStockError } from '../../../shared/domain-error';
import type { Result } from '../../../shared/result';
import type { Product } from './product';

export interface ProductRepositoryPort {
  findAll(): Promise<Result<Product[], InfrastructureError>>;
  findById(id: string): Promise<Result<Product | null, InfrastructureError>>;
  /** Atomically decrements stock only if `stock >= quantity`; never leaves it negative. */
  decrementStock(
    id: string,
    quantity: number,
  ): Promise<Result<Product, OutOfStockError | InfrastructureError>>;
}
