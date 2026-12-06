import { infrastructureError, notFound } from '@shared/domain-error';
import { err, ok } from '@shared/result';
import { aProduct } from '@test/builders/product.builder';
import { InMemoryProductRepository } from '@test/fakes/in-memory-product.repository';
import { GetProductUseCase } from './get-product.use-case';

describe('GetProductUseCase', () => {
  const product = aProduct().build();
  const setup = () => {
    const products = new InMemoryProductRepository([product]);
    return { products, useCase: new GetProductUseCase(products) };
  };

  it('returns the product when it exists', async () => {
    const { useCase } = setup();

    await expect(useCase.execute(product.id)).resolves.toEqual(ok(product));
  });

  it('returns NOT_FOUND when it does not exist', async () => {
    const { useCase } = setup();

    await expect(useCase.execute('missing')).resolves.toEqual(err(notFound('Product', 'missing')));
  });

  it('propagates infrastructure errors', async () => {
    const { products, useCase } = setup();
    jest.spyOn(products, 'findById').mockResolvedValueOnce(err(infrastructureError('down')));

    await expect(useCase.execute(product.id)).resolves.toEqual(err(infrastructureError('down')));
  });
});
