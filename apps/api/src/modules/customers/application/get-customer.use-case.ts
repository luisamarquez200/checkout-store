import { type InfrastructureError, type NotFoundError, notFound } from '@shared/domain-error';
import { err, ok, type Result } from '@shared/result';
import type { Customer } from '@modules/customers/domain/customer.entity';
import type { CustomerRepositoryPort } from '@modules/customers/domain/customer-repository.port';

export class GetCustomerUseCase {
  constructor(private readonly customers: CustomerRepositoryPort) {}

  async execute(id: string): Promise<Result<Customer, NotFoundError | InfrastructureError>> {
    const found = await this.customers.findById(id);
    if (!found.ok) return found;
    if (!found.value) return err(notFound('Customer', id));
    return ok(found.value);
  }
}
