import { ok } from '@shared/result';
import { aProduct } from '@test/builders/product.builder';
import { InMemoryProductRepository } from '@test/fakes/in-memory-product.repository';
import { ListProductsUseCase } from './list-products.use-case';

describe('ListProductsUseCase', () => {
  it('returns every product with its stock', async () => {
    const products = [aProduct().build(), aProduct().withId('product-2').withStock(0).build()];
    const useCase = new ListProductsUseCase(new InMemoryProductRepository(products));

    await expect(useCase.execute()).resolves.toEqual(ok(products));
  });
});
