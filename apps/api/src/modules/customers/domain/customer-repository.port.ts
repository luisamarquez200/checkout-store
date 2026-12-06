import type { InfrastructureError } from '@shared/domain-error';
import type { Result } from '@shared/result';
import type { Customer } from './customer.entity';
import type { Email } from './email.value-object';

export interface CustomerRepositoryPort {
  findById(id: string): Promise<Result<Customer | null, InfrastructureError>>;
  findByEmail(email: Email): Promise<Result<Customer | null, InfrastructureError>>;
  save(customer: Customer): Promise<Result<Customer, InfrastructureError>>;
}
