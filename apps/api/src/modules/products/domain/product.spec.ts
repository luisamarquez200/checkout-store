import { buildProduct } from '../../../../test/fixtures/products';
import { hasStockFor } from './product';

describe('hasStockFor', () => {
  it('is true when stock covers the quantity', () => {
    expect(hasStockFor(buildProduct({ stock: 2 }), 2)).toBe(true);
  });

  it('is false when stock is below the quantity', () => {
    expect(hasStockFor(buildProduct({ stock: 1 }), 2)).toBe(false);
  });
});
