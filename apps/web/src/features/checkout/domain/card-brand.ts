import { digitsOnly } from './card-number';

export const CardBrand = { VISA: 'VISA', MASTERCARD: 'MASTERCARD' } as const;
export type CardBrand = (typeof CardBrand)[keyof typeof CardBrand];

const MASTERCARD_2_SERIES = { min: 2221, max: 2720 };

const isMastercard = (digits: string): boolean => {
  if (/^5[1-5]/.test(digits)) return true;
  const prefix = Number(digits.slice(0, 4));
  return (
    digits.length >= 4 && prefix >= MASTERCARD_2_SERIES.min && prefix <= MASTERCARD_2_SERIES.max
  );
};

/** Detects the brand from the first digits (IIN); null while unknown or unsupported. */
export const detectCardBrand = (value: string): CardBrand | null => {
  const digits = digitsOnly(value);
  if (digits.startsWith('4')) return CardBrand.VISA;
  if (isMastercard(digits)) return CardBrand.MASTERCARD;
  return null;
};
