import type { InfrastructureError } from '../../../shared/domain-error';
import type { Result } from '../../../shared/result';
import type { Product } from './product';

export interface ProductRepositoryPort {
  findAll(): Promise<Result<Product[], InfrastructureError>>;
  findById(id: string): Promise<Result<Product | null, InfrastructureError>>;
}
