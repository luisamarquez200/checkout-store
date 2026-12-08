import { useId } from 'react';
import { cx } from '@/shared/lib/class-names';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { PriceTag } from '@/shared/ui/price-tag';
import { QuantityStepper } from '@/shared/ui/quantity-stepper';
import type { Product } from '@/features/products/domain/product';
import { PRODUCTS_TEXT } from '@/features/products/constants';
import { maxPurchasableQuantity } from '@/features/products/domain/stock-level';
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

function CardIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <rect x="2.5" y="5" width="19" height="14" rx="2.5" />
      <path d="M2.5 10h19M6.5 15h4" strokeLinecap="round" />
    </svg>
  );
}

export function ProductCard({
  product,
  quantity,
  onQuantityChange,
  onBuy,
  priority = false,
}: ProductCardProps) {
  const titleId = useId();
  const maxQuantity = maxPurchasableQuantity(product.stock);
  const isAvailable = maxQuantity > 0;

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
        <div className={styles.purchase}>
          <div className={styles.priceRow}>
            <PriceTag amountInCents={product.priceInCents} currency={product.currency} size="lg" />
            {isAvailable && (
              <QuantityStepper
                label={PRODUCTS_TEXT.quantity}
                value={quantity}
                max={maxQuantity}
                onChange={onQuantityChange}
                decrementLabel={PRODUCTS_TEXT.decreaseQuantity}
                incrementLabel={PRODUCTS_TEXT.increaseQuantity}
              />
            )}
          </div>
          <Button
            fullWidth
            disabled={!isAvailable}
            aria-label={PRODUCTS_TEXT.buyAccessible}
            leftIcon={<CardIcon />}
            onClick={onBuy}
          >
            {PRODUCTS_TEXT.buy}
          </Button>
        </div>
      </div>
    </Card>
  );
}
