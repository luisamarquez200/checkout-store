import type { Customer } from '@modules/customers/domain/customer.entity';
import type { CustomerRepositoryPort } from '@modules/customers/domain/customer-repository.port';
import type { Email } from '@modules/customers/domain/email.value-object';
import type { InfrastructureError } from '@shared/domain-error';
import { ok, type Result } from '@shared/result';

export class InMemoryCustomerRepository implements CustomerRepositoryPort {
  private readonly customers = new Map<string, Customer>();

  constructor(customers: Customer[] = []) {
    customers.forEach((customer) => this.customers.set(customer.id, customer));
  }

  findById(id: string): Promise<Result<Customer | null, InfrastructureError>> {
    return Promise.resolve(ok(this.customers.get(id) ?? null));
  }

  findByEmail(email: Email): Promise<Result<Customer | null, InfrastructureError>> {
    const found = [...this.customers.values()].find((c) => c.email.value === email.value);
    return Promise.resolve(ok(found ?? null));
  }

  save(customer: Customer): Promise<Result<Customer, InfrastructureError>> {
    this.customers.set(customer.id, customer);
    return Promise.resolve(ok(customer));
  }

  all(): Customer[] {
    return [...this.customers.values()];
  }
}
