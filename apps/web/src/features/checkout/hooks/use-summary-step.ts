import { useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { env } from '@/shared/config/env';
import { LoadStatus } from '@/shared/lib/load-status';
import { selectProductById } from '@/features/products';
import { buildCheckoutOrder } from '@/features/checkout/domain/checkout-order';
import { summarizeOrder } from '@/features/checkout/domain/order-summary';
import {
  loadAcceptanceTokens,
  paymentEditRequested,
  selectAcceptance,
  selectDelivery,
  selectPaymentMethod,
  selectSelection,
} from '@/features/checkout/store/checkout.slice';

export interface Consents {
  terms: boolean;
  personalData: boolean;
}

/** Everything the summary shows plus the order to pay, once every piece is ready. */
export function useSummaryStep() {
  const dispatch = useAppDispatch();
  const selection = useAppSelector(selectSelection);
  const delivery = useAppSelector(selectDelivery);
  const payment = useAppSelector(selectPaymentMethod);
  const acceptance = useAppSelector(selectAcceptance);
  const product = useAppSelector((state) =>
    selection ? selectProductById(state, selection.productId) : undefined,
  );
  const [consents, setConsents] = useState<Consents>({ terms: false, personalData: false });

  useEffect(() => {
    void dispatch(loadAcceptanceTokens());
  }, [dispatch]);

  const isReady = Boolean(product && selection && delivery && payment);
  const hasConsented = consents.terms && consents.personalData;
  const order =
    selection && delivery && payment && acceptance.tokens && hasConsented
      ? buildCheckoutOrder({ selection, delivery, payment, acceptance: acceptance.tokens })
      : null;

  return {
    isReady,
    product,
    quantity: selection?.quantity ?? 0,
    amounts:
      product && selection
        ? summarizeOrder(product.priceInCents, selection.quantity, env.fees)
        : null,
    card: payment?.card ?? null,
    delivery,
    acceptance,
    acceptanceFailed: acceptance.status === LoadStatus.FAILED,
    consents,
    setConsent: (consent: keyof Consents, value: boolean) => {
      setConsents((current) => ({ ...current, [consent]: value }));
    },
    retryAcceptance: () => void dispatch(loadAcceptanceTokens()),
    order,
    editPayment: () => dispatch(paymentEditRequested()),
  };
}
