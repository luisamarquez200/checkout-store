import { useState } from 'react';
import type { Product } from '@/features/products/domain/product';
import { clampQuantity } from '@/features/products/domain/stock-level';

/** Remembers the quantity chosen per product, always within the current stock. */
export function useQuantitySelection() {
  const [chosen, setChosen] = useState<Readonly<Record<string, number>>>({});

  const quantityOf = (product: Product) => clampQuantity(chosen[product.id] ?? 1, product.stock);

  const chooseQuantity = (productId: string, quantity: number) => {
    setChosen((current) => ({ ...current, [productId]: quantity }));
  };

  return { quantityOf, chooseQuantity };
}
