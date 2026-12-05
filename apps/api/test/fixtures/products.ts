import type { Product } from '../../src/modules/products/domain/product';
import type { ProductRepositoryPort } from '../../src/modules/products/domain/product-repository.port';

export const buildProduct = (overrides: Partial<Product> = {}): Product => ({
  id: 'product-1',
  name: 'Wireless Headphones',
  description: 'Noise cancelling over-ear headphones',
  priceInCents: 25_000_000,
  currency: 'COP',
  stock: 5,
  imageUrl: 'https://example.com/headphones.webp',
  ...overrides,
});

export const mockProductRepository = (): jest.Mocked<ProductRepositoryPort> => ({
  findAll: jest.fn(),
  findById: jest.fn(),
  decrementStock: jest.fn(),
});
