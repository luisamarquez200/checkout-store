import type { Customer } from '@modules/customers/domain/customer.entity';
import type { CustomerResponse } from './customer-response.dto';

export const toCustomerResponse = (customer: Customer): CustomerResponse => ({
  id: customer.id,
  fullName: customer.fullName,
  email: customer.email.value,
  phone: customer.phone,
  createdAt: customer.createdAt.toISOString(),
});
