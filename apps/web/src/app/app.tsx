import { CheckoutProgress, CheckoutStep, PaymentStep, SummaryStep } from '@/features/checkout';
import { ProductPage } from '@/features/products';
import { ResultPage } from '@/features/transaction';
import { APP_TEXT } from './constants';
import { usePurchaseFlow } from './use-purchase-flow';
import styles from './app.module.scss';

function LogoMark() {
  return (
    <span className={styles.logoMark} aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M6 8h12l-1 12H7L6 8Z" strokeLinejoin="round" />
        <path d="M9 8V7a3 3 0 0 1 6 0v1" strokeLinecap="round" />
      </svg>
    </span>
  );
}

function ShieldCheckIcon() {
  return (
    <svg
      className={styles.shield}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      <path d="M12 3 5 6v5c0 4.5 3 8.3 7 10 4-1.7 7-5.5 7-10V6l-7-3Z" strokeLinejoin="round" />
      <path d="m9 12 2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function App() {
  const { step, start, pay, finish, isPaying, payError } = usePurchaseFlow();

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div className={styles.bar}>
          <p className={styles.brand}>
            <LogoMark />
            {APP_TEXT.storeName}
          </p>
          <span className={styles.secure} role="img" aria-label={APP_TEXT.securePayment}>
            <ShieldCheckIcon />
            <span className={styles.secureText}>{APP_TEXT.securePayment}</span>
          </span>
        </div>
      </header>
      <div className={styles.progress}>
        <CheckoutProgress step={step} />
      </div>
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
