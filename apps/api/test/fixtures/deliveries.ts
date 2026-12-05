import type { Delivery, DeliveryAddress } from '../../src/modules/deliveries/domain/delivery';
import type { DeliveryRepositoryPort } from '../../src/modules/deliveries/domain/delivery-repository.port';

export const buildDeliveryAddress = (
  overrides: Partial<DeliveryAddress> = {},
): DeliveryAddress => ({
  addressLine: 'Calle 10 # 20-30',
  city: 'Medellín',
  region: 'Antioquia',
  postalCode: '050021',
  ...overrides,
});

export const buildDelivery = (overrides: Partial<Delivery> = {}): Delivery => ({
  id: 'delivery-1',
  transactionId: 'transaction-1',
  customerId: 'customer-1',
  productId: 'product-1',
  quantity: 1,
  address: buildDeliveryAddress(),
  status: 'PENDING',
  createdAt: '2026-01-01T00:00:00.000Z',
  ...overrides,
});

export const mockDeliveryRepository = (): jest.Mocked<DeliveryRepositoryPort> => ({
  findById: jest.fn(),
  save: jest.fn(),
});
