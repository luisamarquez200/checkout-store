const GROUP_SIZE = 4;
export const MIN_CARD_DIGITS = 13;
export const MAX_CARD_DIGITS = 19;

export const digitsOnly = (value: string): string => value.replace(/\D/g, '');

/** Luhn checksum: doubles every second digit from the right. */
export const passesLuhn = (digits: string): boolean => {
  if (!/^\d+$/.test(digits)) return false;
  let sum = 0;
  for (let index = 0; index < digits.length; index += 1) {
    const digit = Number(digits[digits.length - 1 - index]);
    const doubled = index % 2 === 1 ? digit * 2 : digit;
    sum += doubled > 9 ? doubled - 9 : doubled;
  }
  return sum % 10 === 0;
};

/** `4242424242424242` → `4242 4242 4242 4242`, capped at the longest card number. */
export const formatCardNumber = (value: string): string =>
  digitsOnly(value)
    .slice(0, MAX_CARD_DIGITS)
    .replace(new RegExp(`(\\d{${String(GROUP_SIZE)}})(?=\\d)`, 'g'), '$1 ');

export const lastFourOf = (value: string): string => digitsOnly(value).slice(-GROUP_SIZE);
