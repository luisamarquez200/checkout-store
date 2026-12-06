import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { LoadStatus } from '@/shared/lib/load-status';
import { tokenizationErrorMessage } from '@/features/checkout/constants';
import { prepareCard } from '@/features/checkout/domain/prepared-card';
import {
  checkoutCancelled,
  selectDelivery,
  selectTokenization,
  submitPaymentDetails,
} from '@/features/checkout/store/checkout.slice';
import { useCardForm } from './use-card-form';
import { useDeliveryForm } from './use-delivery-form';

export function usePaymentStep() {
  const dispatch = useAppDispatch();
  const tokenization = useAppSelector(selectTokenization);
  const savedDelivery = useAppSelector(selectDelivery);
  const cardForm = useCardForm();
  const deliveryForm = useDeliveryForm(savedDelivery);

  const submit = () => {
    cardForm.revealErrors();
    deliveryForm.revealErrors();
    const prepared = prepareCard(cardForm.values, new Date());
    if (!prepared.ok || !deliveryForm.isValid) return;
    void dispatch(submitPaymentDetails(prepared.value, deliveryForm.values));
  };

  return {
    cardForm,
    deliveryForm,
    submit,
    cancel: () => dispatch(checkoutCancelled()),
    isSubmitting: tokenization.status === LoadStatus.LOADING,
    errorMessage: tokenization.error ? tokenizationErrorMessage(tokenization.error) : undefined,
  };
}
