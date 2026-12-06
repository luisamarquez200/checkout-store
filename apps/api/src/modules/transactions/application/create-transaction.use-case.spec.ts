import {
  buildCustomer,
  buildCustomerData,
  mockCustomerRepository,
} from '../../../../test/fixtures/customers';
import { buildDeliveryAddress } from '../../../../test/fixtures/deliveries';
import { buildProduct, mockProductRepository } from '../../../../test/fixtures/products';
import { NOW, fixedClock, sequentialIds } from '../../../../test/fixtures/shared';
import {
  FEES,
  buildPaymentDetails,
  buildTransaction,
  mockPaymentGateway,
  mockTransactionRepository,
} from '../../../../test/fixtures/transactions';
import {
  infrastructureError,
  invalidInput,
  notFound,
  outOfStock,
  paymentGatewayError,
} from '../../../shared/domain-error';
import { err, ok } from '../../../shared/result';
import type { Transaction } from '../domain/transaction';
import {
  type CreateTransactionCommand,
  CreateTransactionUseCase,
} from './create-transaction.use-case';

describe('CreateTransactionUseCase', () => {
  const product = buildProduct({ priceInCents: 10_000_000, stock: 3 });
  const customer = buildCustomer({ id: 'customer-existing' });

  const buildCommand = (
    overrides: Partial<CreateTransactionCommand> = {},
  ): CreateTransactionCommand => ({
    productId: product.id,
    customer: buildCustomerData(),
    deliveryAddress: buildDeliveryAddress(),
    payment: buildPaymentDetails(),
    ...overrides,
  });

  const expectedPending: Transaction = buildTransaction({
    id: 'transaction-new',
    reference: 'CS-REF-NEW',
    customerId: customer.id,
    amounts: {
      productAmountInCents: 10_000_000,
      ...FEES,
      totalInCents: 11_300_000,
    },
    createdAt: NOW.toISOString(),
    updatedAt: NOW.toISOString(),
  });

  const setup = (generatedIds: string[] = ['transaction-new']) => {
    const products = mockProductRepository();
    const customers = mockCustomerRepository();
    const transactions = mockTransactionRepository();
    const paymentGateway = mockPaymentGateway();
    const finalizeTransaction = { execute: jest.fn() };
    const ids = sequentialIds(...generatedIds);

    products.findById.mockResolvedValue(ok(product));
    customers.findByEmail.mockResolvedValue(ok(customer));
    customers.save.mockImplementation(async (saved) => ok(saved));
    transactions.create.mockImplementation(async (created) => ok(created));
    transactions.attachExternalId.mockImplementation(async (_id, externalId) =>
      ok({ ...expectedPending, externalId }),
    );
    paymentGateway.createPayment.mockResolvedValue(ok({ externalId: 'ext-1', status: 'PENDING' }));

    const useCase = new CreateTransactionUseCase({
      products,
      customers,
      transactions,
      paymentGateway,
      finalizeTransaction,
      ids,
      references: { generate: () => 'CS-REF-NEW' },
      clock: fixedClock(),
      fees: FEES,
    });
    return { products, customers, transactions, paymentGateway, finalizeTransaction, useCase };
  };

  describe('validation', () => {
    it('reports every invalid field without touching any port', async () => {
      const { products, paymentGateway, useCase } = setup();
      const command = buildCommand({
        quantity: 0,
        customer: buildCustomerData({ email: 'bad' }),
        deliveryAddress: buildDeliveryAddress({ city: '' }),
        payment: buildPaymentDetails({ installments: 0 }),
      });

      await expect(useCase.execute(command)).resolves.toEqual(
        err(
          invalidInput([
            'quantity must be an integer between 1 and 100',
            'email has an invalid format',
            'city must have between 2 and 80 characters',
            'installments must be an integer between 1 and 36',
          ]),
        ),
      );
      expect(products.findById).not.toHaveBeenCalled();
      expect(paymentGateway.createPayment).not.toHaveBeenCalled();
    });
  });

  describe('product checks', () => {
    it('returns NOT_FOUND when the product does not exist', async () => {
      const { products, useCase } = setup();
      products.findById.mockResolvedValue(ok(null));

      await expect(useCase.execute(buildCommand({ productId: 'missing' }))).resolves.toEqual(
        err(notFound('Product', 'missing')),
      );
    });

    it('returns OUT_OF_STOCK when the quantity exceeds the stock', async () => {
      const { transactions, useCase } = setup();

      await expect(useCase.execute(buildCommand({ quantity: 4 }))).resolves.toEqual(
        err(outOfStock(product.id)),
      );
      expect(transactions.create).not.toHaveBeenCalled();
    });

    it('propagates infrastructure errors while loading the product', async () => {
      const { products, useCase } = setup();
      products.findById.mockResolvedValue(err(infrastructureError('db down')));

      await expect(useCase.execute(buildCommand())).resolves.toEqual(
        err(infrastructureError('db down')),
      );
    });

    it('rejects products whose price is not an integer amount', async () => {
      const { products, useCase } = setup();
      products.findById.mockResolvedValue(ok(buildProduct({ priceInCents: 10.5 })));

      await expect(useCase.execute(buildCommand())).resolves.toEqual(
        err(invalidInput(['amounts must be non-negative integers in cents'])),
      );
    });
  });

  describe('customer', () => {
    it('reuses an existing customer found by email', async () => {
      const { customers, transactions, useCase } = setup();

      await useCase.execute(buildCommand());

      expect(customers.findByEmail).toHaveBeenCalledWith('ana@example.com');
      expect(customers.save).not.toHaveBeenCalled();
      expect(transactions.create).toHaveBeenCalledWith(expectedPending);
    });

    it('creates the customer when the email is new', async () => {
      const { customers, transactions, useCase } = setup(['customer-new', 'transaction-new']);
      customers.findByEmail.mockResolvedValue(ok(null));

      await useCase.execute(buildCommand());

      expect(customers.save).toHaveBeenCalledWith(
        buildCustomer({ id: 'customer-new', createdAt: NOW.toISOString() }),
      );
      expect(transactions.create).toHaveBeenCalledWith(
        expect.objectContaining({ customerId: 'customer-new' }),
      );
    });

    it('propagates infrastructure errors while finding the customer', async () => {
      const { customers, useCase } = setup();
      customers.findByEmail.mockResolvedValue(err(infrastructureError('db down')));

      await expect(useCase.execute(buildCommand())).resolves.toEqual(
        err(infrastructureError('db down')),
      );
    });

    it('propagates infrastructure errors while saving the customer', async () => {
      const { customers, transactions, useCase } = setup(['customer-new']);
      customers.findByEmail.mockResolvedValue(ok(null));
      customers.save.mockResolvedValue(err(infrastructureError('db down')));

      await expect(useCase.execute(buildCommand())).resolves.toEqual(
        err(infrastructureError('db down')),
      );
      expect(transactions.create).not.toHaveBeenCalled();
    });
  });

  describe('payment', () => {
    it('charges the total computed by the backend, never a client amount', async () => {
      const { paymentGateway, useCase } = setup();

      await useCase.execute(buildCommand({ quantity: 2 }));

      expect(paymentGateway.createPayment).toHaveBeenCalledWith({
        reference: 'CS-REF-NEW',
        amountInCents: 21_300_000,
        currency: 'COP',
        customerEmail: 'ana@example.com',
        cardToken: 'tok_test_123',
        installments: 1,
        acceptanceToken: 'acceptance-token',
        personalDataAuthToken: 'personal-data-token',
      });
    });

    it('does not charge when the pending transaction cannot be saved', async () => {
      const { transactions, paymentGateway, useCase } = setup();
      transactions.create.mockResolvedValue(err(infrastructureError('db down')));

      await expect(useCase.execute(buildCommand())).resolves.toEqual(
        err(infrastructureError('db down')),
      );
      expect(paymentGateway.createPayment).not.toHaveBeenCalled();
    });

    it('stores the external id while the payment is still pending', async () => {
      const { transactions, finalizeTransaction, useCase } = setup();

      const result = await useCase.execute(buildCommand());

      const expected = { ...expectedPending, externalId: 'ext-1' };
      expect(result).toEqual(ok(expected));
      expect(transactions.attachExternalId).toHaveBeenCalledWith(
        'transaction-new',
        'ext-1',
        NOW.toISOString(),
      );
      expect(finalizeTransaction.execute).not.toHaveBeenCalled();
    });

    it('finalizes right away when the gateway answers with a final status', async () => {
      const { paymentGateway, finalizeTransaction, useCase } = setup();
      const approved = { ...expectedPending, status: 'APPROVED' as const };
      paymentGateway.createPayment.mockResolvedValue(
        ok({ externalId: 'ext-1', status: 'APPROVED', statusMessage: 'OK' }),
      );
      finalizeTransaction.execute.mockResolvedValue(ok(approved));

      await expect(useCase.execute(buildCommand())).resolves.toEqual(ok(approved));
      expect(finalizeTransaction.execute).toHaveBeenCalledWith({
        transactionId: 'transaction-new',
        status: 'APPROVED',
        externalId: 'ext-1',
        statusMessage: 'OK',
      });
    });

    it('ends in ERROR when the gateway rejects the request', async () => {
      const { paymentGateway, finalizeTransaction, useCase } = setup();
      const failed = { ...expectedPending, status: 'ERROR' as const };
      paymentGateway.createPayment.mockResolvedValue(
        err(paymentGatewayError('REJECTED', 'Invalid card token')),
      );
      finalizeTransaction.execute.mockResolvedValue(ok(failed));

      await expect(useCase.execute(buildCommand())).resolves.toEqual(ok(failed));
      expect(finalizeTransaction.execute).toHaveBeenCalledWith({
        transactionId: 'transaction-new',
        status: 'ERROR',
        statusMessage: 'Invalid card token',
      });
    });

    it('stays PENDING when the gateway is unavailable, to be settled later', async () => {
      const { paymentGateway, finalizeTransaction, useCase } = setup();
      paymentGateway.createPayment.mockResolvedValue(
        err(paymentGatewayError('UNAVAILABLE', 'Timeout')),
      );

      await expect(useCase.execute(buildCommand())).resolves.toEqual(ok(expectedPending));
      expect(finalizeTransaction.execute).not.toHaveBeenCalled();
    });
  });
});
