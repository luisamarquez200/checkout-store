import { ProductPage } from '@/features/products';
import { APP_TEXT } from './constants';
import styles from './app.module.scss';

/** The checkout steps plug in here; until then buying keeps the shopper on the catalog. */
const startCheckout = () => undefined;

export function App() {
  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <p className={styles.brand}>{APP_TEXT.storeName}</p>
      </header>
      <main className={styles.main}>
        <ProductPage onBuy={startCheckout} />
      </main>
    </div>
  );
}
