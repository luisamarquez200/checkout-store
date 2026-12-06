import { invalidInput } from '@shared/domain-error';
import { Quantity } from '@shared/domain/quantity.value-object';
import { err } from '@shared/result';
import { aProduct } from '@test/builders/product.builder';
import { unwrap } from '@test/support/unwrap';
import { Product } from './product.entity';

describe('Product', () => {
  it('rejects a negative or fractional stock and an empty name', () => {
    const { id, description, price, imageUrl } = aProduct().build();

    const result = Product.create({ id, name: '', description, price, stock: -1, imageUrl });

    expect(result).toEqual(
      err(
        invalidInput([
          'name must have between 1 and 200 characters',
          'stock must be an integer between 0 and 1000000',
        ]),
      ),
    );
  });

  it('knows whether it has stock for a quantity', () => {
    const product = aProduct().withStock(2).build();

    expect(product.hasStockFor(unwrap(Quantity.create(2)))).toBe(true);
    expect(product.hasStockFor(unwrap(Quantity.create(3)))).toBe(false);
  });

  it('is immutable', () => {
    expect(Object.isFrozen(aProduct().build())).toBe(true);
  });
});
