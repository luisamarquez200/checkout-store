import { err, ok } from '@/shared/lib/result';
import { CardBrand } from './card-brand';
import { FieldError } from './field-error';
import { prepareCard } from './prepared-card';

const NOW = new Date(2026, 11, 6);
const values = {
  number: '4242 4242 4242 4242',
  holder: ' Ana Gómez ',
  expiry: '08/28',
  cvc: '123',
};

describe('prepareCard', () => {
  it('splits the card into what the gateway needs and what the app keeps', () => {
    expect(prepareCard(values, NOW)).toEqual(
      ok({
        card: {
          number: '4242424242424242',
          cvc: '123',
          expMonth: '08',
          expYear: '28',
          holder: 'Ana Gómez',
        },
        summary: { brand: CardBrand.VISA, lastFour: '4242' },
      }),
    );
  });

  it('returns the field errors of an invalid card', () => {
    expect(prepareCard({ ...values, cvc: '1' }, NOW)).toEqual(err({ cvc: FieldError.INVALID }));
  });
});
