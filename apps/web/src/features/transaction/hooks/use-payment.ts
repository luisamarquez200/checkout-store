import { useAppDispatch, useAppSelector } from '@/app/hooks';
import type { CheckoutOrder } from '@/features/checkout';
import { LoadStatus } from '@/shared/lib/load-status';
import { paymentErrorMessage } from '@/features/transaction/constants';
import { payOrder, selectPayment } from '@/features/transaction/store/transaction.slice';

export function usePayment() {
  const dispatch = useAppDispatch();
  const payment = useAppSelector(selectPayment);

  return {
    pay: (order: CheckoutOrder) => dispatch(payOrder(order)),
    isPaying: payment.status === LoadStatus.LOADING,
    errorMessage: payment.error ? paymentErrorMessage(payment.error) : undefined,
  };
}
