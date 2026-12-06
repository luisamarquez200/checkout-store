import { type InvalidInputError, invalidInput } from '@shared/domain-error';
import { combine, err, ok, type Result } from '@shared/result';
import { validateOneOf, validatePattern } from '@shared/validation';

export const CardBrand = { VISA: 'VISA', MASTERCARD: 'MASTERCARD' } as const;
export type CardBrand = (typeof CardBrand)[keyof typeof CardBrand];

const CARD_BRANDS = Object.values(CardBrand);
const LAST_FOUR_PATTERN = /^\d{4}$/;

export interface CardSummaryInput {
  brand: string;
  lastFour: string;
}

/** The only card data the backend keeps: brand and last four digits. */
export class CardSummary {
  private constructor(
    readonly brand: CardBrand,
    readonly lastFour: string,
  ) {
    Object.freeze(this);
  }

  static create(input: CardSummaryInput): Result<CardSummary, InvalidInputError> {
    const validated = combine([
      validateOneOf('card.brand', input.brand, CARD_BRANDS),
      validatePattern('card.lastFour', input.lastFour, LAST_FOUR_PATTERN),
    ]);
    if (!validated.ok) return err(invalidInput(validated.error));

    const [brand, lastFour] = validated.value;
    return ok(new CardSummary(brand, lastFour));
  }
}
