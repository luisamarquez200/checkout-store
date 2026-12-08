import { Customer, type CustomerInput } from '@modules/customers/domain/customer.entity';
import { NOW } from '@test/support/time';
import { unwrap } from '@test/support/unwrap';

export const CUSTOMER_ID = '0b7d3c1e-2f4a-4c5b-8d6e-7f8a9b0c1d01';

class CustomerBuilder {
  private input: CustomerInput = {
    id: CUSTOMER_ID,
    fullName: 'Ana Gómez',
    email: 'ana@example.com',
    phone: '3001234567',
    createdAt: NOW,
  };

  withId(id: string): this {
    this.input = { ...this.input, id };
    return this;
  }

  withEmail(email: string): this {
    this.input = { ...this.input, email };
    return this;
  }

  build(): Customer {
    return unwrap(Customer.create(this.input));
  }
}

export const aCustomer = (): CustomerBuilder => new CustomerBuilder();
