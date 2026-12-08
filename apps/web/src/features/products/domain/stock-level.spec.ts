import {
  clampQuantity,
  MAX_QUANTITY_PER_ORDER,
  maxPurchasableQuantity,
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

describe('maxPurchasableQuantity', () => {
  it('allows every unit in stock', () => {
    expect(maxPurchasableQuantity(2)).toBe(2);
  });

  it('caps the quantity per order', () => {
    expect(maxPurchasableQuantity(50)).toBe(MAX_QUANTITY_PER_ORDER);
  });

  it('allows nothing when out of stock', () => {
    expect(maxPurchasableQuantity(0)).toBe(0);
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
