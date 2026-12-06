import { SummaryBackdrop } from '@/features/checkout/components/summary-backdrop';
import type { CheckoutOrder } from '@/features/checkout/domain/checkout-order';
import { useSummaryStep } from '@/features/checkout/hooks/use-summary-step';

export interface SummaryStepProps {
  onPay: (order: CheckoutOrder) => void;
  isPaying: boolean;
  payError?: string;
}

/** Step 3: summary in a backdrop; paying is delegated to the transaction feature. */
export function SummaryStep({ onPay, isPaying, payError }: SummaryStepProps) {
  const summary = useSummaryStep();
  const { product, amounts, card, delivery, order } = summary;
  if (!product || !amounts || !card || !delivery) return null;

  return (
    <SummaryBackdrop
      open
      productName={product.name}
      quantity={summary.quantity}
      currency={product.currency}
      amounts={amounts}
      card={card}
      delivery={delivery}
      acceptance={{
        tokens: summary.acceptance.tokens,
        failed: summary.acceptanceFailed,
        onRetry: summary.retryAcceptance,
      }}
      consents={summary.consents}
      onConsentChange={summary.setConsent}
      canPay={order !== null}
      isPaying={isPaying}
      payError={payError}
      onPay={() => {
        if (order) onPay(order);
      }}
      onEdit={summary.editPayment}
    />
  );
}
