import { CheckoutProgress, CheckoutStep, PaymentStep, SummaryStep } from '@/features/checkout';
import { ProductPage } from '@/features/products';
import { ResultPage } from '@/features/transaction';
import { APP_TEXT } from './constants';
import { usePurchaseFlow } from './use-purchase-flow';
import styles from './app.module.scss';

export function App() {
  const { step, start, pay, finish, isPaying, payError } = usePurchaseFlow();

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div className={styles.bar}>
          <p className={styles.brand}>{APP_TEXT.storeName}</p>
          <CheckoutProgress step={step} />
        </div>
      </header>
      <main className={styles.main}>
        {step === CheckoutStep.RESULT ? (
          <ResultPage onFinish={finish} />
        ) : (
          <ProductPage onBuy={start} />
        )}
      </main>
      {step === CheckoutStep.PAYMENT && <PaymentStep />}
      {step === CheckoutStep.SUMMARY && (
        <SummaryStep onPay={pay} isPaying={isPaying} payError={payError} />
      )}
    </div>
  );
}
