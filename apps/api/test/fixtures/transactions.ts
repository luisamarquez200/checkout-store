import type { OrderFulfillmentPort } from '../../src/modules/transactions/domain/order-fulfillment.port';
import type { PaymentDetails } from '../../src/modules/transactions/domain/payment-details';
import type { PaymentGatewayPort } from '../../src/modules/transactions/domain/payment-gateway.port';
import type { Transaction } from '../../src/modules/transactions/domain/transaction';
import type { TransactionRepositoryPort } from '../../src/modules/transactions/domain/transaction-repository.port';
import { buildDeliveryAddress } from './deliveries';

export const FEES = { baseFeeInCents: 500_000, deliveryFeeInCents: 800_000 };

export const buildPaymentDetails = (overrides: Partial<PaymentDetails> = {}): PaymentDetails => ({
  cardToken: 'tok_test_123',
  acceptanceToken: 'acceptance-token',
  personalDataAuthToken: 'personal-data-token',
  installments: 1,
  card: { brand: 'VISA', lastFour: '4242' },
  ...overrides,
});

export const buildTransaction = (overrides: Partial<Transaction> = {}): Transaction => ({
  id: 'transaction-1',
  reference: 'CS-REF-1',
  productId: 'product-1',
  customerId: 'customer-1',
  quantity: 1,
  amounts: {
    productAmountInCents: 25_000_000,
    ...FEES,
    totalInCents: 26_300_000,
  },
  currency: 'COP',
  status: 'PENDING',
  card: { brand: 'VISA', lastFour: '4242' },
  deliveryAddress: buildDeliveryAddress(),
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...overrides,
});

export const mockTransactionRepository = (): jest.Mocked<TransactionRepositoryPort> => ({
  create: jest.fn(),
  findById: jest.fn(),
  findByReference: jest.fn(),
  attachExternalId: jest.fn(),
  finalizeIfPending: jest.fn(),
  markOutOfStock: jest.fn(),
});

export const mockOrderFulfillment = (): jest.Mocked<OrderFulfillmentPort> => ({
  fulfill: jest.fn(),
});

export const mockPaymentGateway = (): jest.Mocked<PaymentGatewayPort> => ({
  createPayment: jest.fn(),
  getPayment: jest.fn(),
});
