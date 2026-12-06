import { buildProduct, mockProductRepository } from '../../../../test/fixtures/products';
import { infrastructureError } from '../../../shared/domain-error';
import { err, ok } from '../../../shared/result';
import { ListProductsUseCase } from './list-products.use-case';

describe('ListProductsUseCase', () => {
  it('returns every product', async () => {
    const repository = mockProductRepository();
    const products = [buildProduct(), buildProduct({ id: 'product-2' })];
    repository.findAll.mockResolvedValue(ok(products));

    await expect(new ListProductsUseCase(repository).execute()).resolves.toEqual(ok(products));
  });

  it('propagates infrastructure errors', async () => {
    const repository = mockProductRepository();
    const failure = err(infrastructureError('db down'));
    repository.findAll.mockResolvedValue(failure);

    await expect(new ListProductsUseCase(repository).execute()).resolves.toEqual(failure);
  });
});
