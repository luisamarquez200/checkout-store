import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { CUSTOMER_REPOSITORY } from '@modules/customers/customers.tokens';
import { toCustomerResponse } from '@modules/customers/infrastructure/http/customer-response.mapper';
import { DELIVERY_REPOSITORY } from '@modules/deliveries/deliveries.tokens';
import { toDeliveryResponse } from '@modules/deliveries/infrastructure/http/delivery-response.mapper';
import { toProductResponse } from '@modules/products/infrastructure/http/product-response.mapper';
import { PRODUCT_REPOSITORY } from '@modules/products/products.tokens';
import { infrastructureError } from '@shared/domain-error';
import { err } from '@shared/result';
import { aCustomer, CUSTOMER_ID } from '@test/builders/customer.builder';
import { aDelivery, DELIVERY_ID } from '@test/builders/delivery.builder';
import { aProduct, PRODUCT_ID } from '@test/builders/product.builder';
import { InMemoryCustomerRepository } from '@test/fakes/in-memory-customer.repository';
import { InMemoryDeliveryRepository } from '@test/fakes/in-memory-delivery.repository';
import { InMemoryProductRepository } from '@test/fakes/in-memory-product.repository';
import { createTestApp, httpServerOf } from '@test/support/test-app';

const UNKNOWN_ID = '00000000-0000-4000-8000-000000000000';

describe('read endpoints (e2e)', () => {
  let app: INestApplication;
  const product = aProduct().build();
  const customer = aCustomer().build();
  const delivery = aDelivery().build();
  const products = new InMemoryProductRepository([product]);

  beforeAll(async () => {
    app = await createTestApp([
      [PRODUCT_REPOSITORY, products],
      [CUSTOMER_REPOSITORY, new InMemoryCustomerRepository([customer])],
      [DELIVERY_REPOSITORY, new InMemoryDeliveryRepository([delivery])],
    ]);
  });

  afterAll(async () => {
    await app.close();
  });

  afterEach(() => jest.restoreAllMocks());

  const get = (path: string) => request(httpServerOf(app)).get(`/api/v1${path}`);

  describe('GET /products', () => {
    it('lists products as response DTOs', async () => {
      const response = await get('/products');

      expect(response.status).toBe(200);
      expect(response.body).toEqual([toProductResponse(product)]);
      expect(response.body).toEqual([
        expect.objectContaining({ priceInCents: 25_000_000, currency: 'COP', stock: 5 }),
      ]);
    });

    it('hides infrastructure details behind a 500', async () => {
      jest
        .spyOn(products, 'findAll')
        .mockResolvedValueOnce(err(infrastructureError('Persistence operation failed')));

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
      const response = await get(`/products/${PRODUCT_ID}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual(toProductResponse(product));
    });

    it('returns 404 when it does not exist', async () => {
      const response = await get(`/products/${UNKNOWN_ID}`);

      expect(response.status).toBe(404);
      expect(response.body).toEqual({
        statusCode: 404,
        error: 'Not Found',
        message: `Product ${UNKNOWN_ID} not found`,
      });
    });

    it('rejects ids that are not uuids', async () => {
      const findById = jest.spyOn(products, 'findById');

      const response = await get('/products/not-a-uuid');

      expect(response.status).toBe(400);
      expect(findById).not.toHaveBeenCalled();
    });
  });

  describe('GET /customers/:id', () => {
    it('returns the customer with ISO dates', async () => {
      const response = await get(`/customers/${CUSTOMER_ID}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual(toCustomerResponse(customer));
    });

    it('returns 404 when it does not exist', async () => {
      expect((await get(`/customers/${UNKNOWN_ID}`)).status).toBe(404);
    });
  });

  describe('GET /deliveries/:id', () => {
    it('returns the delivery', async () => {
      const response = await get(`/deliveries/${DELIVERY_ID}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual(toDeliveryResponse(delivery));
    });

    it('returns 404 when it does not exist', async () => {
      expect((await get(`/deliveries/${UNKNOWN_ID}`)).status).toBe(404);
    });
  });
});
