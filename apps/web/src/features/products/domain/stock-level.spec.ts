import {
  clampQuantity,
  MAX_QUANTITY_PER_ORDER,
  purchasableQuantities,
  StockLevel,
  stockLevelOf,
} from './stock-level';

describe('stockLevelOf', () => {
  it.each([
    [0, StockLevel.OUT_OF_STOCK],
    [-1, StockLevel.OUT_OF_STOCK],
    [1, StockLevel.LOW],
    [3, StockLevel.LOW],
    [4, StockLevel.AVAILABLE],
  ])('classifies a stock of %p as %p', (stock, level) => {
    expect(stockLevelOf(stock)).toBe(level);
  });
});

describe('purchasableQuantities', () => {
  it('offers one option per unit in stock', () => {
    expect(purchasableQuantities(2)).toEqual([1, 2]);
  });

  it('caps the options per order', () => {
    expect(purchasableQuantities(50)).toHaveLength(MAX_QUANTITY_PER_ORDER);
  });

  it('offers nothing when out of stock', () => {
    expect(purchasableQuantities(0)).toEqual([]);
  });
});

describe('clampQuantity', () => {
  it.each([
    [3, 10, 3],
    [4, 2, 2],
    [9, 50, MAX_QUANTITY_PER_ORDER],
    [2, 0, 1],
  ])('clamps %p units with a stock of %p to %p', (quantity, stock, expected) => {
    expect(clampQuantity(quantity, stock)).toBe(expected);
  });
});
