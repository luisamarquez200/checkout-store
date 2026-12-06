import type { AcceptanceTokens } from './acceptance-tokens';
import type { DeliveryFormValues } from './delivery-validation';
import type { CardSummary } from './prepared-card';

/** Single installment: the store does not offer credit plans. */
export const DEFAULT_INSTALLMENTS = 1;

/** Body of POST /transactions. It carries no amounts: the backend prices the order. */
export interface CheckoutOrder {
  productId: string;
  quantity: number;
  customer: { fullName: string; email: string; phone: string };
  deliveryAddress: { addressLine: string; city: string; region: string; postalCode?: string };
  payment: {
    cardToken: string;
    acceptanceToken: string;
    personalDataAuthToken: string;
    installments: number;
    card: CardSummary;
  };
}

export interface CheckoutOrderParts {
  selection: { productId: string; quantity: number };
  delivery: DeliveryFormValues;
  payment: { token: string; card: CardSummary };
  acceptance: AcceptanceTokens;
}

const optional = (value: string): string | undefined => value.trim() || undefined;

export const buildCheckoutOrder = ({
  selection,
  delivery,
  payment,
  acceptance,
}: CheckoutOrderParts): CheckoutOrder => ({
  productId: selection.productId,
  quantity: selection.quantity,
  customer: {
    fullName: delivery.fullName.trim(),
    email: delivery.email.trim(),
    phone: delivery.phone.trim(),
  },
  deliveryAddress: {
    addressLine: delivery.addressLine.trim(),
    city: delivery.city.trim(),
    region: delivery.region.trim(),
    postalCode: optional(delivery.postalCode),
  },
  payment: {
    cardToken: payment.token,
    acceptanceToken: acceptance.endUserPolicy.token,
    personalDataAuthToken: acceptance.personalDataAuthorization.token,
    installments: DEFAULT_INSTALLMENTS,
    card: payment.card,
  },
});
