import { CheckoutProgress, CheckoutStep, PaymentStep, SummaryStep } from '@/features/checkout';
import { ProductPage } from '@/features/products';
import { ResultPage } from '@/features/transaction';
import { APP_TEXT } from './constants';
import { usePurchaseFlow } from './use-purchase-flow';
import styles from './app.module.scss';

function LockIcon() {
  return (
    <svg className={styles.lock} viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 2a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V7a5 5 0 0 0-5-5Zm-3 8V7a3 3 0 1 1 6 0v3H9Z"
      />
    </svg>
  );
}

export function App() {
  const { step, start, pay, finish, isPaying, payError } = usePurchaseFlow();

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div className={styles.bar}>
          <div className={styles.topRow}>
            <p className={styles.brand}>{APP_TEXT.storeName}</p>
            <p className={styles.secure}>
              <LockIcon />
              {APP_TEXT.securePayment}
            </p>
          </div>
          <div className={styles.progress}>
            <CheckoutProgress step={step} />
          </div>
        </div>
      </header>
      <main className={styles.main}>
        {step === CheckoutStep.RESULT ? (
          <div className={styles.narrow}>
            <ResultPage onFinish={finish} />
          </div>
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
