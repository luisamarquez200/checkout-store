import { type InvalidInputError, invalidInput } from '@shared/domain-error';
import { combine, err, ok, type Result } from '@shared/result';
import { toFieldValidation, validateIntegerInRange, validateText } from '@shared/validation';
import { CardSummary, type CardSummaryInput } from './card-summary.value-object';

export interface PaymentDetailsInput {
  cardToken: string;
  acceptanceToken: string;
  personalDataAuthToken: string;
  installments: number;
  card: CardSummaryInput;
}

const TOKEN_LENGTH = { min: 1, max: 1000 };
const INSTALLMENTS = { min: 1, max: 36 };

/** One-time payment tokens: they are used to charge and are never persisted. */
export class PaymentDetails {
  private constructor(
    readonly cardToken: string,
    readonly acceptanceToken: string,
    readonly personalDataAuthToken: string,
    readonly installments: number,
    readonly card: CardSummary,
  ) {
    Object.freeze(this);
  }

  static create(input: PaymentDetailsInput): Result<PaymentDetails, InvalidInputError> {
    const validated = combine([
      validateText('cardToken', input.cardToken, TOKEN_LENGTH),
      validateText('acceptanceToken', input.acceptanceToken, TOKEN_LENGTH),
      validateText('personalDataAuthToken', input.personalDataAuthToken, TOKEN_LENGTH),
      validateIntegerInRange('installments', input.installments, INSTALLMENTS),
      toFieldValidation(CardSummary.create(input.card)),
    ]);
    if (!validated.ok) return err(invalidInput(validated.error));

    const [cardToken, acceptanceToken, personalDataAuthToken, installments, card] = validated.value;
    return ok(
      new PaymentDetails(cardToken, acceptanceToken, personalDataAuthToken, installments, card),
    );
  }
}
