import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { CUSTOMER_REPOSITORY } from '../../src/modules/customers/customers.tokens';
import { DELIVERY_REPOSITORY } from '../../src/modules/deliveries/deliveries.tokens';
import { PRODUCT_REPOSITORY } from '../../src/modules/products/products.tokens';
import { infrastructureError } from '../../src/shared/domain-error';
import { err, ok } from '../../src/shared/result';
import { buildCustomer, mockCustomerRepository } from '../fixtures/customers';
import { buildDelivery, mockDeliveryRepository } from '../fixtures/deliveries';
import { buildProduct, mockProductRepository } from '../fixtures/products';
import { createTestApp } from '../support/test-app';

const ID = '6f1c2a0e-8a4b-4f61-9a3e-1d2b3c4d5e01';

describe('read endpoints (e2e)', () => {
  let app: INestApplication;
  const products = mockProductRepository();
  const customers = mockCustomerRepository();
  const deliveries = mockDeliveryRepository();

  beforeAll(async () => {
    app = await createTestApp([
      [PRODUCT_REPOSITORY, products],
      [CUSTOMER_REPOSITORY, customers],
      [DELIVERY_REPOSITORY, deliveries],
    ]);
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => jest.resetAllMocks());

  const get = (path: string) => request(app.getHttpServer()).get(`/api/v1${path}`);

  describe('GET /products', () => {
    it('lists products', async () => {
      const product = buildProduct({ id: ID });
      products.findAll.mockResolvedValue(ok([product]));

      const response = await get('/products');

      expect(response.status).toBe(200);
      expect(response.body).toEqual([product]);
    });

    it('hides infrastructure details behind a 500', async () => {
      products.findAll.mockResolvedValue(err(infrastructureError('Persistence operation failed')));

      const response = await get('/products');

      expect(response.status).toBe(500);
      expect(response.body).toEqual({
        statusCode: 500,
        error: 'Internal Server Error',
        message: 'Unexpected error',
      });
    });
  });

  describe('GET /products/:id', () => {
    it('returns the product', async () => {
      const product = buildProduct({ id: ID });
      products.findById.mockResolvedValue(ok(product));

      const response = await get(`/products/${ID}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual(product);
    });

    it('returns 404 when it does not exist', async () => {
      products.findById.mockResolvedValue(ok(null));

      const response = await get(`/products/${ID}`);

      expect(response.status).toBe(404);
      expect(response.body).toEqual({
        statusCode: 404,
        error: 'Not Found',
        message: `Product ${ID} not found`,
      });
    });

    it('rejects ids that are not uuids', async () => {
      const response = await get('/products/not-a-uuid');

      expect(response.status).toBe(400);
      expect(products.findById).not.toHaveBeenCalled();
    });
  });

  describe('GET /customers/:id', () => {
    it('returns the customer', async () => {
      const customer = buildCustomer({ id: ID });
      customers.findById.mockResolvedValue(ok(customer));

      const response = await get(`/customers/${ID}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual(customer);
    });

    it('returns 404 when it does not exist', async () => {
      customers.findById.mockResolvedValue(ok(null));

      expect((await get(`/customers/${ID}`)).status).toBe(404);
    });
  });

  describe('GET /deliveries/:id', () => {
    it('returns the delivery', async () => {
      const delivery = buildDelivery({ id: ID });
      deliveries.findById.mockResolvedValue(ok(delivery));

      const response = await get(`/deliveries/${ID}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual(delivery);
    });

    it('returns 404 when it does not exist', async () => {
      deliveries.findById.mockResolvedValue(ok(null));

      expect((await get(`/deliveries/${ID}`)).status).toBe(404);
    });
  });
});
