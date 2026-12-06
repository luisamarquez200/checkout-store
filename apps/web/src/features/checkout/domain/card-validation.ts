import { detectCardBrand } from './card-brand';
import { isExpired, parseExpiry } from './card-expiry';
import { MAX_CARD_DIGITS, MIN_CARD_DIGITS, digitsOnly, passesLuhn } from './card-number';
import { FieldError, type FieldErrors, compactErrors } from './field-error';

export interface CardFormValues {
  number: string;
  holder: string;
  expiry: string;
  cvc: string;
}

export type CardField = keyof CardFormValues;

const HOLDER_PATTERN = /^[\p{L} '.-]{5,64}$/u;
const CVC_PATTERN = /^\d{3,4}$/;

const validateNumber = (value: string): FieldError | undefined => {
  const digits = digitsOnly(value);
  if (!digits) return FieldError.REQUIRED;
  if (digits.length < MIN_CARD_DIGITS || digits.length > MAX_CARD_DIGITS) return FieldError.INVALID;
  if (!passesLuhn(digits)) return FieldError.INVALID;
  return detectCardBrand(digits) ? undefined : FieldError.UNSUPPORTED_BRAND;
};

const validateHolder = (value: string): FieldError | undefined => {
  if (!value.trim()) return FieldError.REQUIRED;
  return HOLDER_PATTERN.test(value.trim()) ? undefined : FieldError.INVALID;
};

const validateExpiry = (value: string, now: Date): FieldError | undefined => {
  if (!value.trim()) return FieldError.REQUIRED;
  const expiry = parseExpiry(value);
  if (!expiry) return FieldError.INVALID;
  return isExpired(expiry, now) ? FieldError.EXPIRED : undefined;
};

const validateCvc = (value: string): FieldError | undefined => {
  if (!value) return FieldError.REQUIRED;
  return CVC_PATTERN.test(value) ? undefined : FieldError.INVALID;
};

export const validateCard = (values: CardFormValues, now: Date): FieldErrors<CardField> =>
  compactErrors<CardField>([
    ['number', validateNumber(values.number)],
    ['holder', validateHolder(values.holder)],
    ['expiry', validateExpiry(values.expiry, now)],
    ['cvc', validateCvc(values.cvc)],
  ]);
