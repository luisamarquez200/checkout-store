import {
  type InfrastructureError,
  type NotFoundError,
  notFound,
} from '../../../shared/domain-error';
import { err, ok, type Result } from '../../../shared/result';
import type { Customer } from '../domain/customer';
import type { CustomerRepositoryPort } from '../domain/customer-repository.port';

export class GetCustomerUseCase {
  constructor(private readonly customers: CustomerRepositoryPort) {}

  async execute(id: string): Promise<Result<Customer, NotFoundError | InfrastructureError>> {
    const found = await this.customers.findById(id);
    if (!found.ok) return found;
    if (!found.value) return err(notFound('Customer', id));
    return ok(found.value);
  }
}
