import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { CUSTOMER_REPOSITORY } from '../../src/modules/customers/customers.tokens';
import { PRODUCT_REPOSITORY } from '../../src/modules/products/products.tokens';
import {
  ORDER_FULFILLMENT,
  PAYMENT_GATEWAY,
  TRANSACTION_REPOSITORY,
} from '../../src/modules/transactions/transactions.tokens';
import { infrastructureError, paymentGatewayError } from '../../src/shared/domain-error';
import { err, ok } from '../../src/shared/result';
import { buildCustomer, buildCustomerData, mockCustomerRepository } from '../fixtures/customers';
import { buildDeliveryAddress } from '../fixtures/deliveries';
import { buildSignedEvent } from '../fixtures/payment-events';
import { buildProduct, mockProductRepository } from '../fixtures/products';
import {
  buildPaymentDetails,
  buildTransaction,
  mockOrderFulfillment,
  mockPaymentGateway,
  mockTransactionRepository,
} from '../fixtures/transactions';
import { TEST_CONFIG, createTestApp } from '../support/test-app';

const PRODUCT_ID = '6f1c2a0e-8a4b-4f61-9a3e-1d2b3c4d5e01';
const TRANSACTION_ID = '0b9a7c6d-1e2f-4a3b-8c4d-5e6f7a8b9c0d';

describe('transactions and webhooks (e2e)', () => {
  let app: INestApplication;
  const products = mockProductRepository();
  const customers = mockCustomerRepository();
  const transactions = mockTransactionRepository();
  const paymentGateway = mockPaymentGateway();
  const fulfillment = mockOrderFulfillment();

  const product = buildProduct({ id: PRODUCT_ID, priceInCents: 10_000_000, stock: 2 });
  const pending = buildTransaction({
    id: TRANSACTION_ID,
    productId: PRODUCT_ID,
    externalId: 'ext-1',
    amounts: {
      productAmountInCents: 10_000_000,
      baseFeeInCents: 500_000,
      deliveryFeeInCents: 800_000,
      totalInCents: 11_300_000,
    },
  });

  const validBody = () => ({
    productId: PRODUCT_ID,
    quantity: 1,
    customer: buildCustomerData(),
    deliveryAddress: buildDeliveryAddress(),
    payment: buildPaymentDetails(),
  });

  beforeAll(async () => {
    app = await createTestApp([
      [PRODUCT_REPOSITORY, products],
      [CUSTOMER_REPOSITORY, customers],
      [TRANSACTION_REPOSITORY, transactions],
      [PAYMENT_GATEWAY, paymentGateway],
      [ORDER_FULFILLMENT, fulfillment],
    ]);
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    jest.resetAllMocks();
    products.findById.mockResolvedValue(ok(product));
    customers.findByEmail.mockResolvedValue(ok(buildCustomer()));
    transactions.create.mockImplementation(async (created) => ok(created));
    transactions.attachExternalId.mockImplementation(async (id, externalId) =>
      ok({ ...pending, id, externalId }),
    );
    fulfillment.fulfill.mockImplementation(async ({ transaction }) => ok(transaction));
  });

  const server = () => app.getHttpServer();

  describe('POST /api/v1/transactions', () => {
    it('creates a pending transaction charged with the backend total', async () => {
      paymentGateway.createPayment.mockResolvedValue(
        ok({ externalId: 'ext-1', status: 'PENDING' }),
      );

      const response = await request(server()).post('/api/v1/transactions').send(validBody());

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({ status: 'PENDING', externalId: 'ext-1' });
      expect(paymentGateway.createPayment).toHaveBeenCalledWith(
        expect.objectContaining({ amountInCents: 11_300_000, currency: 'COP' }),
      );
    });

    it('rejects amounts or card data sent by the client', async () => {
      const body = {
        ...validBody(),
        amountInCents: 1,
        payment: { ...buildPaymentDetails(), cardNumber: '4242424242424242', cvc: '123' },
      };

      const response = await request(server()).post('/api/v1/transactions').send(body);

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        statusCode: 400,
        error: 'Bad Request',
        message: expect.arrayContaining([
          'property amountInCents should not exist',
          'payment.property cardNumber should not exist',
          'payment.property cvc should not exist',
        ]),
      });
      expect(transactions.create).not.toHaveBeenCalled();
    });

    it('validates nested fields', async () => {
      const body = { ...validBody(), customer: { ...buildCustomerData(), email: 'nope' } };

      const response = await request(server()).post('/api/v1/transactions').send(body);

      expect(response.status).toBe(400);
      expect(response.body.message).toEqual(['customer.email must be an email']);
    });

    it('answers 409 when there is not enough stock', async () => {
      const response = await request(server())
        .post('/api/v1/transactions')
        .send({ ...validBody(), quantity: 3 });

      expect(response.status).toBe(409);
      expect(response.body.error).toBe('Conflict');
    });

    it('fulfills right away when the gateway approves synchronously', async () => {
      paymentGateway.createPayment.mockResolvedValue(
        ok({ externalId: 'ext-1', status: 'APPROVED' }),
      );
      transactions.finalizeIfPending.mockImplementation(async (id, change) =>
        ok({ transitioned: true, transaction: { ...pending, id, ...change } }),
      );

      const response = await request(server()).post('/api/v1/transactions').send(validBody());

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({ status: 'APPROVED', fulfillmentStatus: 'FULFILLED' });
      expect(fulfillment.fulfill).toHaveBeenCalledTimes(1);
    });

    it('ends in ERROR when the gateway rejects the request', async () => {
      paymentGateway.createPayment.mockResolvedValue(
        err(paymentGatewayError('REJECTED', 'The payment gateway rejected the payment request')),
      );
      transactions.finalizeIfPending.mockImplementation(async (id, change) =>
        ok({ transitioned: true, transaction: { ...pending, id, ...change } }),
      );

      const response = await request(server()).post('/api/v1/transactions').send(validBody());

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({ status: 'ERROR' });
    });
  });

  describe('GET /api/v1/transactions/:id', () => {
    it('polls the gateway and finalizes a pending transaction', async () => {
      transactions.findById.mockResolvedValue(ok(pending));
      paymentGateway.getPayment.mockResolvedValue(
        ok({ externalId: 'ext-1', status: 'DECLINED', statusMessage: 'Fondos insuficientes' }),
      );
      transactions.finalizeIfPending.mockImplementation(async (_id, change) =>
        ok({ transitioned: true, transaction: { ...pending, ...change } }),
      );

      const response = await request(server()).get(`/api/v1/transactions/${TRANSACTION_ID}`);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        status: 'DECLINED',
        statusMessage: 'Fondos insuficientes',
      });
    });

    it('answers 404 for an unknown transaction', async () => {
      transactions.findById.mockResolvedValue(ok(null));

      const response = await request(server()).get(`/api/v1/transactions/${TRANSACTION_ID}`);

      expect(response.status).toBe(404);
    });
  });

  describe('POST /api/v1/webhooks/payments', () => {
    const secret = TEST_CONFIG.paymentGateway.eventsSecret;
    const gatewayTransaction = {
      id: 'ext-1',
      reference: pending.reference,
      status: 'APPROVED',
      amount_in_cents: 11_300_000,
      currency: 'COP',
    };

    const post = (body: object) => request(server()).post('/api/v1/webhooks/payments').send(body);

    it('finalizes the transaction of a verified event', async () => {
      transactions.findByReference.mockResolvedValue(ok(pending));
      transactions.finalizeIfPending.mockImplementation(async (_id, change) =>
        ok({ transitioned: true, transaction: { ...pending, ...change } }),
      );

      const response = await post(buildSignedEvent({ secret, transaction: gatewayTransaction }));

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ received: true });
      expect(transactions.finalizeIfPending).toHaveBeenCalledWith(
        TRANSACTION_ID,
        expect.objectContaining({ status: 'APPROVED', externalId: 'ext-1' }),
      );
      expect(fulfillment.fulfill).toHaveBeenCalledTimes(1);
    });

    it('does not fulfill twice when polling already finalized it', async () => {
      transactions.findByReference.mockResolvedValue(ok(pending));
      transactions.finalizeIfPending.mockResolvedValue(
        ok({ transitioned: false, transaction: { ...pending, status: 'APPROVED' } }),
      );

      const response = await post(buildSignedEvent({ secret, transaction: gatewayTransaction }));

      expect(response.status).toBe(200);
      expect(fulfillment.fulfill).not.toHaveBeenCalled();
    });

    it('rejects events with an invalid checksum', async () => {
      const response = await post(
        buildSignedEvent({ secret: 'wrong-secret', transaction: gatewayTransaction }),
      );

      expect(response.status).toBe(400);
      expect(response.body.message).toEqual(['Invalid event signature']);
      expect(transactions.findByReference).not.toHaveBeenCalled();
    });

    it('acknowledges events for unknown references without retrying', async () => {
      transactions.findByReference.mockResolvedValue(ok(null));

      const response = await post(buildSignedEvent({ secret, transaction: gatewayTransaction }));

      expect(response.status).toBe(200);
    });

    it('acknowledges other event types without processing them', async () => {
      const response = await post(
        buildSignedEvent({ secret, transaction: gatewayTransaction, event: 'nequi_token.updated' }),
      );

      expect(response.status).toBe(200);
      expect(transactions.findByReference).not.toHaveBeenCalled();
    });

    it('asks for a retry when persistence fails', async () => {
      transactions.findByReference.mockResolvedValue(err(infrastructureError('db down')));

      const response = await post(buildSignedEvent({ secret, transaction: gatewayTransaction }));

      expect(response.status).toBe(500);
    });
  });
});
