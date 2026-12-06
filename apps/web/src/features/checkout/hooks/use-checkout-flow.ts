import { useAppDispatch, useAppSelector } from '@/app/hooks';
import type { PurchaseSelection } from '@/features/products';
import {
  checkoutFinished,
  checkoutStarted,
  resultShown,
  selectCheckoutStep,
} from '@/features/checkout/store/checkout.slice';

/** What the app shell needs to move between steps. */
export function useCheckoutFlow() {
  const dispatch = useAppDispatch();
  const step = useAppSelector(selectCheckoutStep);

  return {
    step,
    start: (selection: PurchaseSelection) => dispatch(checkoutStarted(selection)),
    showResult: () => dispatch(resultShown()),
    finish: () => dispatch(checkoutFinished()),
  };
}
