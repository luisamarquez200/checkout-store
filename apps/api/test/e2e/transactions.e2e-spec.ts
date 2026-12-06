import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { z } from 'zod';
import { CUSTOMER_REPOSITORY } from '@modules/customers/customers.tokens';
import { DELIVERY_REPOSITORY } from '@modules/deliveries/deliveries.tokens';
import { PRODUCT_REPOSITORY } from '@modules/products/products.tokens';
import { TransactionStatus } from '@modules/transactions/domain/transaction.entity';
import {
  ORDER_FULFILLMENT,
  PAYMENT_GATEWAY,
  TRANSACTION_REPOSITORY,
} from '@modules/transactions/transactions.tokens';
import { infrastructureError, PaymentGatewayErrorKind } from '@shared/domain-error';
import { err } from '@shared/result';
import { anAddressInput, TRANSACTION_ID } from '@test/builders/delivery.builder';
import { buildSignedEvent } from '@test/builders/payment-event.builder';
import { aProduct, PRODUCT_ID } from '@test/builders/product.builder';
import {
  aPaymentInput,
  aTransaction,
  EXTERNAL_ID,
  REFERENCE,
} from '@test/builders/transaction.builder';
import { FakePaymentGateway } from '@test/fakes/fake-payment-gateway';
import { InMemoryCustomerRepository } from '@test/fakes/in-memory-customer.repository';
import { InMemoryDeliveryRepository } from '@test/fakes/in-memory-delivery.repository';
import { InMemoryOrderFulfillment } from '@test/fakes/in-memory-order-fulfillment';
import { InMemoryProductRepository } from '@test/fakes/in-memory-product.repository';
import { InMemoryTransactionRepository } from '@test/fakes/in-memory-transaction.repository';
import { createTestApp, httpServerOf, TEST_CONFIG } from '@test/support/test-app';

const PRICE_IN_CENTS = 10_000_000;
const TOTAL_IN_CENTS = 11_300_000;

const validBody = () => ({
  productId: PRODUCT_ID,
  quantity: 1,
  customer: { fullName: 'Ana Gómez', email: 'ana@example.com', phone: '3001234567' },
  deliveryAddress: anAddressInput(),
  payment: aPaymentInput(),
});

describe('transactions and webhooks (e2e)', () => {
  let app: INestApplication;
  let products: InMemoryProductRepository;
  let transactions: InMemoryTransactionRepository;
  let deliveries: InMemoryDeliveryRepository;
  let gateway: FakePaymentGateway;

  const pending = () => aTransaction().withExternalId().build();

  beforeEach(async () => {
    products = new InMemoryProductRepository([
      aProduct().withPriceInCents(PRICE_IN_CENTS).withStock(2).build(),
    ]);
    transactions = new InMemoryTransactionRepository();
    deliveries = new InMemoryDeliveryRepository();
    gateway = new FakePaymentGateway();
    app = await createTestApp([
      [PRODUCT_REPOSITORY, products],
      [CUSTOMER_REPOSITORY, new InMemoryCustomerRepository()],
      [DELIVERY_REPOSITORY, deliveries],
      [TRANSACTION_REPOSITORY, transactions],
      [PAYMENT_GATEWAY, gateway],
      [ORDER_FULFILLMENT, new InMemoryOrderFulfillment(products, transactions, deliveries)],
    ]);
  });

  afterEach(async () => {
    await app.close();
  });

  const server = () => httpServerOf(app);
  const createTransaction = (body: object) =>
    request(server()).post('/api/v1/transactions').send(body);

  describe('POST /api/v1/transactions', () => {
    it('creates a pending transaction charged with the backend total', async () => {
      const response = await createTransaction(validBody());

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        status: 'PENDING',
        externalId: EXTERNAL_ID,
        currency: 'COP',
        amounts: { productAmountInCents: PRICE_IN_CENTS, totalInCents: TOTAL_IN_CENTS },
        card: { brand: 'VISA', lastFour: '4242' },
      });
      expect(gateway.requests[0]?.amount.amountInCents).toBe(TOTAL_IN_CENTS);
    });

    it('never returns payment tokens', async () => {
      const response = await createTransaction(validBody());

      expect(JSON.stringify(response.body)).not.toContain('tok_test_123');
    });

    it('rejects amounts or card data sent by the client', async () => {
      const body = {
        ...validBody(),
        amountInCents: 1,
        payment: { ...aPaymentInput(), cardNumber: '4242424242424242', cvc: '123' },
      };

      const response = await createTransaction(body);

      expect(response.status).toBe(400);
      const { message } = z.object({ message: z.array(z.string()) }).parse(response.body);
      expect(message).toEqual(
        expect.arrayContaining([
          'property amountInCents should not exist',
          'payment.property cardNumber should not exist',
          'payment.property cvc should not exist',
        ]),
      );
      expect(transactions.all()).toHaveLength(0);
    });

    it('validates nested fields', async () => {
      const body = { ...validBody(), customer: { ...validBody().customer, email: 'nope' } };

      const response = await createTransaction(body);

      expect(response.status).toBe(400);
      expect(response.body).toMatchObject({ message: ['customer.email must be an email'] });
    });

    it('answers 409 when there is not enough stock', async () => {
      const response = await createTransaction({ ...validBody(), quantity: 3 });

      expect(response.status).toBe(409);
      expect(response.body).toMatchObject({ error: 'Conflict' });
    });

    it('fulfills right away when the gateway approves synchronously', async () => {
      gateway.answerWithStatus(TransactionStatus.APPROVED);

      const response = await createTransaction(validBody());

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({ status: 'APPROVED', fulfillmentStatus: 'FULFILLED' });
      expect(products.stockOf(PRODUCT_ID)).toBe(1);
      expect(deliveries.all()).toHaveLength(1);
    });

    it('ends in ERROR when the gateway rejects the request', async () => {
      gateway.failWith(PaymentGatewayErrorKind.REJECTED, 'Rejected');

      const response = await createTransaction(validBody());

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({ status: 'ERROR', statusMessage: 'Rejected' });
    });
  });

  describe('GET /api/v1/transactions/:id', () => {
    it('polls the gateway and finalizes a pending transaction', async () => {
      await transactions.create(pending());
      gateway.answerWithStatus(TransactionStatus.DECLINED, 'Fondos insuficientes');

      const response = await request(server()).get(`/api/v1/transactions/${TRANSACTION_ID}`);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        id: TRANSACTION_ID,
        status: 'DECLINED',
        statusMessage: 'Fondos insuficientes',
      });
    });

    it('answers 404 for an unknown transaction', async () => {
      const response = await request(server()).get(`/api/v1/transactions/${TRANSACTION_ID}`);

      expect(response.status).toBe(404);
    });
  });

  describe('POST /api/v1/webhooks/payments', () => {
    const secret = TEST_CONFIG.paymentGateway.eventsSecret;
    const gatewayTransaction = {
      id: EXTERNAL_ID,
      reference: REFERENCE,
      status: 'APPROVED',
      amount_in_cents: aTransaction().build().amounts.total.amountInCents,
      currency: 'COP',
    };
    const approvedEvent = () => buildSignedEvent({ secret, transaction: gatewayTransaction });

    const post = (body: object) => request(server()).post('/api/v1/webhooks/payments').send(body);

    it('finalizes and fulfills the transaction of a verified event', async () => {
      await transactions.create(pending());

      const response = await post(approvedEvent());

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ received: true });
      expect(transactions.get(TRANSACTION_ID)).toMatchObject({
        status: TransactionStatus.APPROVED,
        fulfillmentStatus: 'FULFILLED',
      });
      expect(products.stockOf(PRODUCT_ID)).toBe(1);
    });

    it('decrements stock once when the event arrives twice', async () => {
      await transactions.create(pending());

      await post(approvedEvent());
      const second = await post(approvedEvent());

      expect(second.status).toBe(200);
      expect(products.stockOf(PRODUCT_ID)).toBe(1);
      expect(deliveries.all()).toHaveLength(1);
    });

    it('rejects events with an invalid checksum', async () => {
      const findByReference = jest.spyOn(transactions, 'findByReference');

      const response = await post(
        buildSignedEvent({ secret: 'wrong-secret', transaction: gatewayTransaction }),
      );

      expect(response.status).toBe(400);
      expect(response.body).toMatchObject({ message: ['Invalid event signature'] });
      expect(findByReference).not.toHaveBeenCalled();
    });

    it('acknowledges events for unknown references without retrying', async () => {
      const response = await post(approvedEvent());

      expect(response.status).toBe(200);
    });

    it('acknowledges other event types without processing them', async () => {
      const findByReference = jest.spyOn(transactions, 'findByReference');

      const response = await post(
        buildSignedEvent({ secret, transaction: gatewayTransaction, event: 'nequi_token.updated' }),
      );

      expect(response.status).toBe(200);
      expect(findByReference).not.toHaveBeenCalled();
    });

    it('asks for a retry when persistence fails', async () => {
      jest
        .spyOn(transactions, 'findByReference')
        .mockResolvedValueOnce(err(infrastructureError('db down')));

      const response = await post(approvedEvent());

      expect(response.status).toBe(500);
    });
  });
});
