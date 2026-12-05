import { buildPaymentDetails } from '../../../../test/fixtures/transactions';
import { invalidInput } from '../../../shared/domain-error';
import { err, ok } from '../../../shared/result';
import { type PaymentDetails, validatePaymentDetails } from './payment-details';

describe('validatePaymentDetails', () => {
  it('accepts valid details', () => {
    const details = buildPaymentDetails({ card: { brand: 'MASTERCARD', lastFour: '5100' } });

    expect(validatePaymentDetails(details)).toEqual(ok(details));
  });

  it('reports every invalid field', () => {
    const details = {
      cardToken: '',
      acceptanceToken: ' ',
      personalDataAuthToken: '',
      installments: 0,
      card: { brand: 'AMEX', lastFour: '12a4' },
    } as unknown as PaymentDetails;

    expect(validatePaymentDetails(details)).toEqual(
      err(
        invalidInput([
          'cardToken must have between 1 and 1000 characters',
          'acceptanceToken must have between 1 and 1000 characters',
          'personalDataAuthToken must have between 1 and 1000 characters',
          'installments must be an integer between 1 and 36',
          'card.brand must be VISA or MASTERCARD',
          'card.lastFour has an invalid format',
        ]),
      ),
    );
  });
});
