import { PaymentModal } from '@/features/checkout/components/payment-modal';
import { usePaymentStep } from '@/features/checkout/hooks/use-payment-step';

/** Step 2: card and delivery data in a modal over the product. */
export function PaymentStep() {
  const { cardForm, deliveryForm, submit, cancel, isSubmitting, errorMessage } = usePaymentStep();

  return (
    <PaymentModal
      open
      card={{
        values: cardForm.values,
        errors: cardForm.errors,
        brand: cardForm.brand,
        onChange: cardForm.change,
        onBlur: cardForm.touch,
      }}
      delivery={{
        values: deliveryForm.values,
        errors: deliveryForm.errors,
        onChange: deliveryForm.change,
        onBlur: deliveryForm.touch,
      }}
      isSubmitting={isSubmitting}
      errorMessage={errorMessage}
      onSubmit={submit}
      onClose={cancel}
    />
  );
}
