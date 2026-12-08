import { useId } from 'react';
import { cx } from '@/shared/lib/class-names';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { PriceTag } from '@/shared/ui/price-tag';
import { Select } from '@/shared/ui/select';
import type { Product } from '@/features/products/domain/product';
import { PRODUCTS_TEXT } from '@/features/products/constants';
import { purchasableQuantities } from '@/features/products/domain/stock-level';
import { StockBadge } from './stock-badge';
import styles from './product-card.module.scss';

/** Product photos are 600 × 600 WebP files. */
export const PRODUCT_IMAGE_SIZE = 600;

export interface ProductCardProps {
  product: Product;
  quantity: number;
  onQuantityChange: (quantity: number) => void;
  onBuy: () => void;
  /** The first product is the main image: loaded eagerly with high priority. */
  priority?: boolean;
}

const toOptions = (stock: number) =>
  purchasableQuantities(stock).map((value) => ({ value: String(value), label: String(value) }));

export function ProductCard({
  product,
  quantity,
  onQuantityChange,
  onBuy,
  priority = false,
}: ProductCardProps) {
  const titleId = useId();
  const options = toOptions(product.stock);
  const isAvailable = options.length > 0;

  return (
    <Card
      as="article"
      className={cx(styles.card, !isAvailable && styles.soldOut)}
      aria-labelledby={titleId}
    >
      <div className={styles.media}>
        <img
          className={styles.image}
          src={product.imageUrl}
          alt=""
          width={PRODUCT_IMAGE_SIZE}
          height={PRODUCT_IMAGE_SIZE}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          decoding="async"
        />
        <span className={styles.stock}>
          <StockBadge stock={product.stock} />
        </span>
      </div>
      <div className={styles.body}>
        <h2 id={titleId} className={styles.name}>
          {product.name}
        </h2>
        <p className={styles.description}>{product.description}</p>
        <PriceTag amountInCents={product.priceInCents} currency={product.currency} size="lg" />
        <div className={styles.actions}>
          {isAvailable && (
            <Select
              label={PRODUCTS_TEXT.quantity}
              options={options}
              value={String(quantity)}
              onChange={(event) => {
                onQuantityChange(Number(event.target.value));
              }}
            />
          )}
          <Button fullWidth disabled={!isAvailable} onClick={onBuy}>
            {PRODUCTS_TEXT.buy}
          </Button>
        </div>
      </div>
    </Card>
  );
}
