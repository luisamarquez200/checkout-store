import { digitsOnly } from './card-number';

export interface CardExpiry {
  month: number;
  year: number;
}

const MONTHS_IN_YEAR = 12;
const CENTURY = 2000;

/** Types `MM/YY` as the user writes digits: `0` `8` `2` → `08/2`. */
export const formatExpiry = (value: string): string => {
  const digits = digitsOnly(value).slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
};

export const parseExpiry = (value: string): CardExpiry | null => {
  const match = /^(\d{2})\/(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const month = Number(match[1]);
  if (month < 1 || month > MONTHS_IN_YEAR) return null;
  return { month, year: CENTURY + Number(match[2]) };
};

/** A card is valid through the last day of its expiry month. */
export const isExpired = ({ month, year }: CardExpiry, now: Date): boolean =>
  year < now.getFullYear() || (year === now.getFullYear() && month < now.getMonth() + 1);

/** Two-digit strings the payment gateway expects: `{ month: '08', year: '28' }`. */
export const toGatewayExpiry = ({ month, year }: CardExpiry): { month: string; year: string } => ({
  month: String(month).padStart(2, '0'),
  year: String(year % 100).padStart(2, '0'),
});
