import { type InvalidInputError, invalidInput } from '../../../shared/domain-error';
import { combine, err, ok, type Result } from '../../../shared/result';
import { validatePattern, validateText } from '../../../shared/validation';

export interface CustomerData {
  fullName: string;
  email: string;
  phone: string;
}

export interface Customer extends CustomerData {
  id: string;
  createdAt: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\+?\d{7,15}$/;

export const validateCustomerData = (
  input: CustomerData,
): Result<CustomerData, InvalidInputError> => {
  const fullName = validateText('fullName', input.fullName, { min: 3, max: 100 });
  const email = validatePattern('email', input.email, EMAIL_PATTERN);
  const phone = validatePattern('phone', input.phone, PHONE_PATTERN);

  const validated = combine([fullName, email, phone]);
  if (!validated.ok) return err(invalidInput(validated.error));

  const [validFullName, validEmail, validPhone] = validated.value;
  return ok({ fullName: validFullName, email: validEmail.toLowerCase(), phone: validPhone });
};

export const createCustomer = (data: CustomerData, id: string, now: Date): Customer => ({
  id,
  ...data,
  createdAt: now.toISOString(),
});
