/** The UI caps one order; the API accepts up to 100 units but a store page does not need more. */
export const MAX_QUANTITY_PER_ORDER = 5;
export const LOW_STOCK_THRESHOLD = 3;

export const StockLevel = {
  OUT_OF_STOCK: 'OUT_OF_STOCK',
  LOW: 'LOW',
  AVAILABLE: 'AVAILABLE',
} as const;
export type StockLevel = (typeof StockLevel)[keyof typeof StockLevel];

export const stockLevelOf = (stock: number): StockLevel => {
  if (stock <= 0) return StockLevel.OUT_OF_STOCK;
  if (stock <= LOW_STOCK_THRESHOLD) return StockLevel.LOW;
  return StockLevel.AVAILABLE;
};

/** Purchasable quantities: 1..min(stock, MAX_QUANTITY_PER_ORDER); empty when out of stock. */
export const purchasableQuantities = (stock: number): number[] =>
  Array.from({ length: Math.max(0, Math.min(stock, MAX_QUANTITY_PER_ORDER)) }, (_, i) => i + 1);

/** Keeps a chosen quantity valid after the stock changes (e.g. after a refetch). */
export const clampQuantity = (quantity: number, stock: number): number =>
  Math.max(1, Math.min(quantity, stock, MAX_QUANTITY_PER_ORDER));
