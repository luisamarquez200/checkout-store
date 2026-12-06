import { TransactionReference } from '@modules/transactions/domain/transaction-reference.value-object';
import {
  FulfillmentStatus,
  TransactionStatus,
} from '@modules/transactions/domain/transaction.entity';
import {
  infrastructureError,
  invalidInput,
  notFound,
  outOfStock,
  PaymentGatewayErrorKind,
} from '@shared/domain-error';
import { Money } from '@shared/domain/money.value-object';
import { err, ok } from '@shared/result';
import { aCustomer } from '@test/builders/customer.builder';
import { anAddressInput, TRANSACTION_ID } from '@test/builders/delivery.builder';
import { aProduct, PRODUCT_ID } from '@test/builders/product.builder';
import { aPaymentInput, EXTERNAL_ID, FEES, REFERENCE } from '@test/builders/transaction.builder';
import { FakePaymentGateway } from '@test/fakes/fake-payment-gateway';
import { InMemoryCustomerRepository } from '@test/fakes/in-memory-customer.repository';
import { InMemoryDeliveryRepository } from '@test/fakes/in-memory-delivery.repository';
import { InMemoryOrderFulfillment } from '@test/fakes/in-memory-order-fulfillment';
import { InMemoryProductRepository } from '@test/fakes/in-memory-product.repository';
import { InMemoryTransactionRepository } from '@test/fakes/in-memory-transaction.repository';
import { fixedClock, NOW, sequentialIds } from '@test/support/time';
import { unwrap } from '@test/support/unwrap';
import {
  type CreateTransactionCommand,
  CreateTransactionUseCase,
} from './create-transaction.use-case';
import { FinalizeTransactionUseCase } from './finalize-transaction.use-case';

const NEW_CUSTOMER_ID = 'customer-new';

const aCommand = (overrides: Partial<CreateTransactionCommand> = {}): CreateTransactionCommand => ({
  productId: PRODUCT_ID,
  customer: { fullName: 'Ana Gómez', email: 'ana@example.com', phone: '3001234567' },
  deliveryAddress: anAddressInput(),
  payment: aPaymentInput(),
  ...overrides,
});

const setup = ({ stock = 3, knownCustomer = false } = {}) => {
  const products = new InMemoryProductRepository([
    aProduct().withPriceInCents(10_000_000).withStock(stock).build(),
  ]);
  const customers = new InMemoryCustomerRepository(knownCustomer ? [aCustomer().build()] : []);
  const transactions = new InMemoryTransactionRepository();
  const deliveries = new InMemoryDeliveryRepository();
  const gateway = new FakePaymentGateway();
  const ids = sequentialIds(NEW_CUSTOMER_ID, TRANSACTION_ID);
  const clock = fixedClock();
  const references = { generate: () => TransactionReference.create(REFERENCE) };
  const finalizeTransaction = new FinalizeTransactionUseCase(
    transactions,
    new InMemoryOrderFulfillment(products, transactions, deliveries),
    ids,
    clock,
  );
  const useCase = new CreateTransactionUseCase({
    products,
    customers,
    transactions,
    paymentGateway: gateway,
    finalizeTransaction,
    ids,
    references,
    clock,
    fees: FEES,
  });
  return { products, customers, transactions, deliveries, gateway, references, useCase };
};

describe('CreateTransactionUseCase', () => {
  describe('validation', () => {
    it('reports every invalid field without charging', async () => {
      const { gateway, transactions, useCase } = setup();
      const command = aCommand({
        quantity: 0,
        customer: { fullName: 'Ana Gómez', email: 'bad', phone: '3001234567' },
        deliveryAddress: anAddressInput({ city: '' }),
        payment: aPaymentInput({ installments: 0 }),
      });

      const result = await useCase.execute(command);

      expect(result).toEqual(
        err(
          invalidInput([
            'quantity must be an integer between 1 and 100',
            'email has an invalid format',
            'city must have between 2 and 80 characters',
            'installments must be an integer between 1 and 36',
          ]),
        ),
      );
      expect(gateway.requests).toHaveLength(0);
      expect(transactions.all()).toHaveLength(0);
    });
  });

  describe('product checks', () => {
    it('returns NOT_FOUND when the product does not exist', async () => {
      const { useCase } = setup();

      const result = await useCase.execute(aCommand({ productId: 'missing' }));

      expect(result).toEqual(err(notFound('Product', 'missing')));
    });

    it('returns OUT_OF_STOCK when the quantity exceeds the stock', async () => {
      const { transactions, useCase } = setup({ stock: 3 });

      const result = await useCase.execute(aCommand({ quantity: 4 }));

      expect(result).toEqual(err(outOfStock(PRODUCT_ID)));
      expect(transactions.all()).toHaveLength(0);
    });

    it('rejects a total that does not fit in a safe integer', async () => {
      const { products, useCase } = setup();
      jest
        .spyOn(products, 'findById')
        .mockResolvedValueOnce(
          ok(aProduct().withPriceInCents(Number.MAX_SAFE_INTEGER).withStock(3).build()),
        );

      const result = await useCase.execute(aCommand({ quantity: 2 }));

      expect(result).toEqual(err(invalidInput(['amount must be a non-negative integer in cents'])));
    });

    it('propagates infrastructure errors while loading the product', async () => {
      const { products, useCase } = setup();
      jest.spyOn(products, 'findById').mockResolvedValueOnce(err(infrastructureError('down')));

      await expect(useCase.execute(aCommand())).resolves.toEqual(err(infrastructureError('down')));
    });
  });

  describe('customer', () => {
    it('reuses an existing customer found by email', async () => {
      const { customers, transactions, useCase } = setup({ knownCustomer: true });

      await useCase.execute(
        aCommand({ customer: { ...aCommand().customer, email: 'ANA@example.com' } }),
      );

      expect(customers.all()).toHaveLength(1);
      expect(transactions.get(TRANSACTION_ID)?.customerId).toBe(aCustomer().build().id);
    });

    it('stores the customer when the email is new', async () => {
      const { customers, transactions, useCase } = setup();

      await useCase.execute(aCommand());

      expect(customers.all()).toEqual([
        expect.objectContaining({ id: NEW_CUSTOMER_ID, createdAt: NOW }),
      ]);
      expect(transactions.get(TRANSACTION_ID)?.customerId).toBe(NEW_CUSTOMER_ID);
    });

    it('propagates infrastructure errors while finding the customer', async () => {
      const { customers, useCase } = setup();
      jest.spyOn(customers, 'findByEmail').mockResolvedValueOnce(err(infrastructureError('down')));

      await expect(useCase.execute(aCommand())).resolves.toEqual(err(infrastructureError('down')));
    });
  });

  describe('transaction', () => {
    it('propagates a reference that could not be generated', async () => {
      const { references, transactions, useCase } = setup();
      jest
        .spyOn(references, 'generate')
        .mockReturnValueOnce(err(invalidInput(['reference has an invalid format'])));

      const result = await useCase.execute(aCommand());

      expect(result).toEqual(err(invalidInput(['reference has an invalid format'])));
      expect(transactions.all()).toHaveLength(0);
    });

    it('does not charge when the pending transaction cannot be stored', async () => {
      const { transactions, gateway, useCase } = setup();
      jest.spyOn(transactions, 'create').mockResolvedValueOnce(err(infrastructureError('down')));

      const result = await useCase.execute(aCommand());

      expect(result).toEqual(err(infrastructureError('down')));
      expect(gateway.requests).toHaveLength(0);
    });
  });

  describe('payment', () => {
    it('charges the total computed by the backend, never a client amount', async () => {
      const { gateway, useCase } = setup();

      await useCase.execute(aCommand({ quantity: 2 }));

      expect(gateway.requests).toEqual([
        {
          reference: REFERENCE,
          amount: unwrap(Money.create(21_300_000)),
          customerEmail: 'ana@example.com',
          cardToken: 'tok_test_123',
          installments: 1,
          acceptanceToken: 'acceptance-token',
          personalDataAuthToken: 'personal-data-token',
        },
      ]);
    });

    it('stores the external id while the payment is still pending', async () => {
      const { transactions, useCase } = setup();

      const result = await useCase.execute(aCommand());

      expect(result.ok && result.value).toMatchObject({
        id: TRANSACTION_ID,
        status: TransactionStatus.PENDING,
        externalId: EXTERNAL_ID,
      });
      expect(transactions.get(TRANSACTION_ID)?.externalId).toBe(EXTERNAL_ID);
    });

    it('propagates infrastructure errors while storing the external id', async () => {
      const { transactions, useCase } = setup();
      jest.spyOn(transactions, 'saveIf').mockResolvedValueOnce(err(infrastructureError('down')));

      await expect(useCase.execute(aCommand())).resolves.toEqual(err(infrastructureError('down')));
    });

    it('finalizes and fulfills right away when the gateway approves', async () => {
      const { gateway, products, deliveries, useCase } = setup();
      gateway.answerWithStatus(TransactionStatus.APPROVED);

      const result = await useCase.execute(aCommand());

      expect(result.ok && result.value).toMatchObject({
        status: TransactionStatus.APPROVED,
        fulfillmentStatus: FulfillmentStatus.FULFILLED,
      });
      expect(products.stockOf(PRODUCT_ID)).toBe(2);
      expect(deliveries.all()).toHaveLength(1);
    });

    it('ends in ERROR when the gateway rejects the request', async () => {
      const { gateway, useCase } = setup();
      gateway.failWith(PaymentGatewayErrorKind.REJECTED, 'Invalid card token');

      const result = await useCase.execute(aCommand());

      expect(result.ok && result.value).toMatchObject({
        status: TransactionStatus.ERROR,
        statusMessage: 'Invalid card token',
      });
    });

    it('stays PENDING when the gateway is unavailable, to be settled later', async () => {
      const { gateway, transactions, useCase } = setup();
      gateway.failWith(PaymentGatewayErrorKind.UNAVAILABLE, 'Timeout');

      const result = await useCase.execute(aCommand());

      expect(result.ok && result.value.status).toBe(TransactionStatus.PENDING);
      expect(transactions.get(TRANSACTION_ID)?.externalId).toBeUndefined();
    });
  });
});
