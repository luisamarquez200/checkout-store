import type {
  AcceptanceTokens,
  CardSummary,
  CardToTokenize,
  DeliveryFormValues,
} from '@/features/checkout';

export const CARD_TOKEN = 'tok_test_123';

export const ACCEPTANCE_TOKENS: AcceptanceTokens = {
  endUserPolicy: { token: 'acceptance-token', permalink: 'https://example.com/terms.pdf' },
  personalDataAuthorization: {
    token: 'personal-data-token',
    permalink: 'https://example.com/personal-data.pdf',
  },
};

export const A_CARD_TO_TOKENIZE: CardToTokenize = {
  number: '4242424242424242',
  cvc: '123',
  expMonth: '08',
  expYear: '28',
  holder: 'Ana Gómez',
};

export const A_CARD_SUMMARY: CardSummary = { brand: 'VISA', lastFour: '4242' };

export const aDelivery = (overrides: Partial<DeliveryFormValues> = {}): DeliveryFormValues => ({
  fullName: 'Ana Gómez',
  email: 'ana@example.com',
  phone: '3001234567',
  addressLine: 'Calle 10 # 20-30',
  city: 'Medellín',
  region: 'Antioquia',
  postalCode: '050021',
  ...overrides,
});
