import { FieldError, type FieldErrors, compactErrors } from './field-error';

/** Same rules as the API, so the user sees errors before paying. */
export interface DeliveryFormValues {
  fullName: string;
  email: string;
  phone: string;
  addressLine: string;
  city: string;
  region: string;
  postalCode: string;
}

export type DeliveryField = keyof DeliveryFormValues;

interface TextRule {
  min: number;
  max: number;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\+?\d{7,15}$/;
const POSTAL_CODE_PATTERN = /^\d{6}$/;

const TEXT_RULES = {
  fullName: { min: 3, max: 100 },
  addressLine: { min: 5, max: 200 },
  city: { min: 2, max: 80 },
  region: { min: 2, max: 80 },
} satisfies Record<string, TextRule>;

const validateText = (value: string, { min, max }: TextRule): FieldError | undefined => {
  const length = value.trim().length;
  if (length === 0) return FieldError.REQUIRED;
  return length < min || length > max ? FieldError.INVALID : undefined;
};

const validatePattern = (value: string, pattern: RegExp): FieldError | undefined => {
  if (!value.trim()) return FieldError.REQUIRED;
  return pattern.test(value.trim()) ? undefined : FieldError.INVALID;
};

const validateOptionalPattern = (value: string, pattern: RegExp): FieldError | undefined =>
  value.trim() && !pattern.test(value.trim()) ? FieldError.INVALID : undefined;

export const validateDelivery = (values: DeliveryFormValues): FieldErrors<DeliveryField> =>
  compactErrors<DeliveryField>([
    ['fullName', validateText(values.fullName, TEXT_RULES.fullName)],
    ['email', validatePattern(values.email, EMAIL_PATTERN)],
    ['phone', validatePattern(values.phone, PHONE_PATTERN)],
    ['addressLine', validateText(values.addressLine, TEXT_RULES.addressLine)],
    ['city', validateText(values.city, TEXT_RULES.city)],
    ['region', validateText(values.region, TEXT_RULES.region)],
    ['postalCode', validateOptionalPattern(values.postalCode, POSTAL_CODE_PATTERN)],
  ]);
