import { type CheckoutOrder, useCheckoutFlow } from '@/features/checkout';
import { transactionCleared, usePayment } from '@/features/transaction';
import { useAppDispatch } from './hooks';

/** Connects the features: checkout produces an order, transaction pays it and shows the result. */
export function usePurchaseFlow() {
  const dispatch = useAppDispatch();
  const checkout = useCheckoutFlow();
  const payment = usePayment();

  const pay = async (order: CheckoutOrder) => {
    const created = await payment.pay(order);
    if (created) checkout.showResult();
  };

  /** Back to the catalog: the product page remounts and reloads the updated stock. */
  const finish = () => {
    checkout.finish();
    dispatch(transactionCleared());
  };

  return {
    step: checkout.step,
    start: checkout.start,
    pay: (order: CheckoutOrder) => {
      void pay(order);
    },
    finish,
    isPaying: payment.isPaying,
    payError: payment.errorMessage,
  };
}
