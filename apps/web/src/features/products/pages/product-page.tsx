import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { ProductCard } from '@/features/products/components/product-card';
import { ProductListSkeleton } from '@/features/products/components/product-list-skeleton';
import { PRODUCTS_TEXT } from '@/features/products/constants';
import { useProducts } from '@/features/products/hooks/use-products';
import { useQuantitySelection } from '@/features/products/hooks/use-quantity-selection';
import styles from './product-page.module.scss';

export interface PurchaseSelection {
  productId: string;
  quantity: number;
}

export interface ProductPageProps {
  onBuy: (selection: PurchaseSelection) => void;
}

export function ProductPage({ onBuy }: ProductPageProps) {
  const { products, isLoading, hasFailed, retry } = useProducts();
  const { quantityOf, chooseQuantity } = useQuantitySelection();

  return (
    <section className={styles.page} aria-labelledby="products-title">
      <header className={styles.heading}>
        <div className={styles.headingText}>
          <h1 id="products-title" className={styles.title}>
            {PRODUCTS_TEXT.title}
          </h1>
          <p className={styles.subtitle}>{PRODUCTS_TEXT.subtitle}</p>
        </div>
        {products.length > 0 && (
          <p className={styles.count}>{PRODUCTS_TEXT.count(products.length)}</p>
        )}
      </header>
      {isLoading && <ProductListSkeleton label={PRODUCTS_TEXT.loading} />}
      {hasFailed && (
        <div className={styles.feedback}>
          <Alert tone="danger">{PRODUCTS_TEXT.loadError}</Alert>
          <Button variant="secondary" onClick={retry}>
            {PRODUCTS_TEXT.retry}
          </Button>
        </div>
      )}
      {!isLoading && !hasFailed && products.length === 0 && <Alert>{PRODUCTS_TEXT.empty}</Alert>}
      <div className={styles.list}>
        {products.map((product, index) => (
          <ProductCard
            key={product.id}
            product={product}
            priority={index === 0}
            quantity={quantityOf(product)}
            onQuantityChange={(quantity) => {
              chooseQuantity(product.id, quantity);
            }}
            onBuy={() => {
              onBuy({ productId: product.id, quantity: quantityOf(product) });
            }}
          />
        ))}
      </div>
    </section>
  );
}
