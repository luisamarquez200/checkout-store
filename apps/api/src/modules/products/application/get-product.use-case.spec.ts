import { buildProduct, mockProductRepository } from '../../../../test/fixtures/products';
import { infrastructureError, notFound } from '../../../shared/domain-error';
import { err, ok } from '../../../shared/result';
import { GetProductUseCase } from './get-product.use-case';

describe('GetProductUseCase', () => {
  const setup = () => {
    const repository = mockProductRepository();
    return { repository, useCase: new GetProductUseCase(repository) };
  };

  it('returns the product when it exists', async () => {
    const { repository, useCase } = setup();
    const product = buildProduct();
    repository.findById.mockResolvedValue(ok(product));

    await expect(useCase.execute(product.id)).resolves.toEqual(ok(product));
    expect(repository.findById).toHaveBeenCalledWith(product.id);
  });

  it('returns NOT_FOUND when it does not exist', async () => {
    const { repository, useCase } = setup();
    repository.findById.mockResolvedValue(ok(null));

    await expect(useCase.execute('missing')).resolves.toEqual(err(notFound('Product', 'missing')));
  });

  it('propagates infrastructure errors', async () => {
    const { repository, useCase } = setup();
    const failure = err(infrastructureError('db down'));
    repository.findById.mockResolvedValue(failure);

    await expect(useCase.execute('product-1')).resolves.toEqual(failure);
  });
});
