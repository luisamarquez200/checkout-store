import { HttpErrorKind } from '@/shared/lib/http-client';
import { err, ok } from '@/shared/lib/result';
import { aProduct } from '@test/builders/product.builder';
import { FakeHttpClient } from '@test/fakes/fake-http-client';
import { createProductsApi } from './products.api';

describe('createProductsApi', () => {
  it('lists the products', async () => {
    const products = [aProduct().build()];
    const http = new FakeHttpClient().answerWith(ok(products));

    await expect(createProductsApi(http).list()).resolves.toEqual(ok(products));
    expect(http.requests).toEqual([{ method: 'GET', path: '/products', headers: {} }]);
  });

  it('rejects products with an unexpected shape', async () => {
    const http = new FakeHttpClient().answerWith(ok([{ id: 'p-1', stock: -1 }]));

    await expect(createProductsApi(http).list()).resolves.toEqual(
      err({ kind: HttpErrorKind.INVALID_RESPONSE, messages: [] }),
    );
  });
});
