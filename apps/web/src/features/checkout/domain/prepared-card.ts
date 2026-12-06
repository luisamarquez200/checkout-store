import type { Result } from '@/shared/lib/result';
import { err, ok } from '@/shared/lib/result';
import { type CardBrand, detectCardBrand } from './card-brand';
import { parseExpiry, toGatewayExpiry } from './card-expiry';
import { digitsOnly, lastFourOf } from './card-number';
import { type CardField, type CardFormValues, validateCard } from './card-validation';
import { type FieldErrors, hasErrors } from './field-error';

/** What the browser sends to the gateway to get a token. Never stored nor sent to our API. */
export interface CardToTokenize {
  number: string;
  cvc: string;
  expMonth: string;
  expYear: string;
  holder: string;
}

/** The only card data the app keeps after tokenizing. */
export interface CardSummary {
  brand: CardBrand;
  lastFour: string;
}

export interface PreparedCard {
  card: CardToTokenize;
  summary: CardSummary;
}

export const prepareCard = (
  values: CardFormValues,
  now: Date,
): Result<PreparedCard, FieldErrors<CardField>> => {
  const errors = validateCard(values, now);
  const expiry = parseExpiry(values.expiry);
  const brand = detectCardBrand(values.number);
  if (hasErrors(errors) || !expiry || !brand) return err(errors);

  const { month, year } = toGatewayExpiry(expiry);
  return ok({
    card: {
      number: digitsOnly(values.number),
      cvc: values.cvc,
      expMonth: month,
      expYear: year,
      holder: values.holder.trim(),
    },
    summary: { brand, lastFour: lastFourOf(values.number) },
  });
};
