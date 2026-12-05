import { type InvalidInputError, invalidInput } from '../../../shared/domain-error';
import { combine, err, ok, type Result } from '../../../shared/result';
import { type FieldValidation, validatePattern, validateText } from '../../../shared/validation';

export interface DeliveryAddress {
  addressLine: string;
  city: string;
  region: string;
  postalCode?: string;
}

export type DeliveryStatus = 'PENDING';

export interface Delivery {
  id: string;
  transactionId: string;
  customerId: string;
  productId: string;
  quantity: number;
  address: DeliveryAddress;
  status: DeliveryStatus;
  createdAt: string;
}

export type NewDelivery = Pick<
  Delivery,
  'transactionId' | 'customerId' | 'productId' | 'quantity' | 'address'
>;

const POSTAL_CODE_PATTERN = /^\d{6}$/;

const validatePostalCode = (value: string | undefined): FieldValidation<string | undefined> =>
  value === undefined || value.trim() === ''
    ? ok(undefined)
    : validatePattern('postalCode', value, POSTAL_CODE_PATTERN);

export const validateDeliveryAddress = (
  input: DeliveryAddress,
): Result<DeliveryAddress, InvalidInputError> => {
  const validated = combine([
    validateText('addressLine', input.addressLine, { min: 5, max: 200 }),
    validateText('city', input.city, { min: 2, max: 80 }),
    validateText('region', input.region, { min: 2, max: 80 }),
    validatePostalCode(input.postalCode),
  ]);
  if (!validated.ok) return err(invalidInput(validated.error));

  const [addressLine, city, region, postalCode] = validated.value;
  return ok(postalCode ? { addressLine, city, region, postalCode } : { addressLine, city, region });
};

export const createDelivery = (data: NewDelivery, id: string, now: Date): Delivery => ({
  id,
  ...data,
  status: 'PENDING',
  createdAt: now.toISOString(),
});
