import { type InvalidInputError, invalidInput } from '../../../shared/domain-error';
import { combine, err, ok, type Result } from '../../../shared/result';
import {
  type FieldValidation,
  validateIntegerInRange,
  validatePattern,
  validateText,
} from '../../../shared/validation';
import type { CardBrand, CardSummary } from './transaction';

export interface PaymentDetails {
  cardToken: string;
  acceptanceToken: string;
  personalDataAuthToken: string;
  installments: number;
  card: CardSummary;
}

const CARD_BRANDS: readonly CardBrand[] = ['VISA', 'MASTERCARD'];
const TOKEN_RULE = { min: 1, max: 1000 };

const validateBrand = (value: unknown): FieldValidation<CardBrand> => {
  const brand = CARD_BRANDS.find((candidate) => candidate === value);
  return brand ? ok(brand) : err(['card.brand must be VISA or MASTERCARD']);
};

export const validatePaymentDetails = (
  input: PaymentDetails,
): Result<PaymentDetails, InvalidInputError> => {
  const validated = combine([
    validateText('cardToken', input.cardToken, TOKEN_RULE),
    validateText('acceptanceToken', input.acceptanceToken, TOKEN_RULE),
    validateText('personalDataAuthToken', input.personalDataAuthToken, TOKEN_RULE),
    validateIntegerInRange('installments', input.installments, { min: 1, max: 36 }),
    validateBrand(input.card.brand),
    validatePattern('card.lastFour', input.card.lastFour, /^\d{4}$/),
  ]);
  if (!validated.ok) return err(invalidInput(validated.error));

  const [cardToken, acceptanceToken, personalDataAuthToken, installments, brand, lastFour] =
    validated.value;
  return ok({
    cardToken,
    acceptanceToken,
    personalDataAuthToken,
    installments,
    card: { brand, lastFour },
  });
};
