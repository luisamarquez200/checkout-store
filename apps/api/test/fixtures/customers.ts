import type { Customer, CustomerData } from '../../src/modules/customers/domain/customer';
import type { CustomerRepositoryPort } from '../../src/modules/customers/domain/customer-repository.port';

export const buildCustomerData = (overrides: Partial<CustomerData> = {}): CustomerData => ({
  fullName: 'Ana Gómez',
  email: 'ana@example.com',
  phone: '3001234567',
  ...overrides,
});

export const buildCustomer = (overrides: Partial<Customer> = {}): Customer => ({
  id: 'customer-1',
  ...buildCustomerData(),
  createdAt: '2026-01-01T00:00:00.000Z',
  ...overrides,
});

export const mockCustomerRepository = (): jest.Mocked<CustomerRepositoryPort> => ({
  findById: jest.fn(),
  findByEmail: jest.fn(),
  save: jest.fn(),
});
