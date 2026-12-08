import { invalidInput } from '@shared/domain-error';
import { err } from '@shared/result';
import { aPaymentInput } from '@test/builders/transaction.builder';
import { unwrap } from '@test/support/unwrap';
import { CardBrand, CardSummary } from './card-summary.value-object';
import { PaymentDetails } from './payment-details.value-object';

describe('CardSummary', () => {
  it('keeps only the brand and the last four digits', () => {
    expect(unwrap(CardSummary.create({ brand: 'MASTERCARD', lastFour: '5100' }))).toEqual(
      expect.objectContaining({ brand: CardBrand.MASTERCARD, lastFour: '5100' }),
    );
  });

  it('rejects unknown brands and malformed digits', () => {
    expect(CardSummary.create({ brand: 'AMEX', lastFour: '42' })).toEqual(
      err(
        invalidInput([
          'card.brand must be one of VISA, MASTERCARD',
          'card.lastFour has an invalid format',
        ]),
      ),
    );
  });
});

describe('PaymentDetails', () => {
  it('accepts valid one-time tokens', () => {
    const payment = unwrap(PaymentDetails.create(aPaymentInput({ installments: 12 })));

    expect(payment).toMatchObject({ cardToken: 'tok_test_123', installments: 12 });
  });

  it('reports every invalid field, including the card', () => {
    const result = PaymentDetails.create(
      aPaymentInput({
        cardToken: '',
        acceptanceToken: '',
        personalDataAuthToken: '',
        installments: 37,
        card: { brand: 'VISA', lastFour: 'abcd' },
      }),
    );

    expect(result).toEqual(
      err(
        invalidInput([
          'cardToken must have between 1 and 1000 characters',
          'acceptanceToken must have between 1 and 1000 characters',
          'personalDataAuthToken must have between 1 and 1000 characters',
          'installments must be an integer between 1 and 36',
          'card.lastFour has an invalid format',
        ]),
      ),
    );
  });
});
