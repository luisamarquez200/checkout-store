import type { InfrastructureError } from '../../../shared/domain-error';
import type { Result } from '../../../shared/result';
import type { Customer } from './customer';

export interface CustomerRepositoryPort {
  findById(id: string): Promise<Result<Customer | null, InfrastructureError>>;
  findByEmail(email: string): Promise<Result<Customer | null, InfrastructureError>>;
  save(customer: Customer): Promise<Result<Customer, InfrastructureError>>;
}
