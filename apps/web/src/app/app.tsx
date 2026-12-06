import {
  CheckoutProgress,
  CheckoutStep,
  PaymentStep,
  SummaryStep,
  useCheckoutFlow,
} from '@/features/checkout';
import { ProductPage } from '@/features/products';
import { APP_TEXT } from './constants';
import styles from './app.module.scss';

/** Paying plugs in with the transaction feature. */
const pay = () => undefined;

export function App() {
  const { step, start } = useCheckoutFlow();

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div className={styles.bar}>
          <p className={styles.brand}>{APP_TEXT.storeName}</p>
          <CheckoutProgress step={step} />
        </div>
      </header>
      <main className={styles.main}>
        <ProductPage onBuy={start} />
      </main>
      {step === CheckoutStep.PAYMENT && <PaymentStep />}
      {step === CheckoutStep.SUMMARY && <SummaryStep onPay={pay} isPaying={false} />}
    </div>
  );
}
