import { Badge, type BadgeTone } from '@/shared/ui/badge';
import { PRODUCTS_TEXT } from '@/features/products/constants';
import { StockLevel, stockLevelOf } from '@/features/products/domain/stock-level';

const TONE_BY_LEVEL: Record<StockLevel, BadgeTone> = {
  [StockLevel.OUT_OF_STOCK]: 'danger',
  [StockLevel.LOW]: 'warning',
  [StockLevel.AVAILABLE]: 'success',
};

const labelOf = (level: StockLevel, stock: number): string => {
  switch (level) {
    case StockLevel.OUT_OF_STOCK:
      return PRODUCTS_TEXT.outOfStock;
    case StockLevel.LOW:
      return PRODUCTS_TEXT.lowStock(stock);
    case StockLevel.AVAILABLE:
      return PRODUCTS_TEXT.available(stock);
  }
};

export interface StockBadgeProps {
  stock: number;
}

export function StockBadge({ stock }: StockBadgeProps) {
  const level = stockLevelOf(stock);
  return <Badge tone={TONE_BY_LEVEL[level]}>{labelOf(level, stock)}</Badge>;
}
