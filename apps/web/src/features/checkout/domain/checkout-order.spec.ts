import {
  A_CARD_SUMMARY,
  ACCEPTANCE_TOKENS,
  aDelivery,
  CARD_TOKEN,
} from '@test/builders/checkout.builder';
import { buildCheckoutOrder } from './checkout-order';

const parts = (postalCode: string) => ({
  selection: { productId: 'p-1', quantity: 2 },
  delivery: aDelivery({ fullName: ' Ana Gómez ', postalCode }),
  payment: { token: CARD_TOKEN, card: A_CARD_SUMMARY },
  acceptance: ACCEPTANCE_TOKENS,
});

describe('buildCheckoutOrder', () => {
  it('builds the transaction request without any amount', () => {
    expect(buildCheckoutOrder(parts('050021'))).toEqual({
      productId: 'p-1',
      quantity: 2,
      customer: { fullName: 'Ana Gómez', email: 'ana@example.com', phone: '3001234567' },
      deliveryAddress: {
        addressLine: 'Calle 10 # 20-30',
        city: 'Medellín',
        region: 'Antioquia',
        postalCode: '050021',
      },
      payment: {
        cardToken: CARD_TOKEN,
        acceptanceToken: 'acceptance-token',
        personalDataAuthToken: 'personal-data-token',
        installments: 1,
        card: A_CARD_SUMMARY,
      },
    });
  });

  it('omits an empty postal code', () => {
    expect(buildCheckoutOrder(parts('  ')).deliveryAddress.postalCode).toBeUndefined();
  });
});
