import { type InvalidInputError, invalidInput } from '@shared/domain-error';
import { combine, err, ok, type Result } from '@shared/result';
import { type FieldValidation, validatePattern, validateText } from '@shared/validation';

export interface DeliveryAddressInput {
  addressLine: string;
  city: string;
  region: string;
  postalCode?: string;
}

const POSTAL_CODE_PATTERN = /^\d{6}$/;

const validatePostalCode = (value: unknown): FieldValidation<string | undefined> =>
  value === undefined || (typeof value === 'string' && value.trim() === '')
    ? ok(undefined)
    : validatePattern('postalCode', value, POSTAL_CODE_PATTERN);

export class DeliveryAddress {
  private constructor(
    readonly addressLine: string,
    readonly city: string,
    readonly region: string,
    readonly postalCode: string | undefined,
  ) {
    Object.freeze(this);
  }

  static create(input: DeliveryAddressInput): Result<DeliveryAddress, InvalidInputError> {
    const validated = combine([
      validateText('addressLine', input.addressLine, { min: 5, max: 200 }),
      validateText('city', input.city, { min: 2, max: 80 }),
      validateText('region', input.region, { min: 2, max: 80 }),
      validatePostalCode(input.postalCode),
    ]);
    if (!validated.ok) return err(invalidInput(validated.error));

    const [addressLine, city, region, postalCode] = validated.value;
    return ok(new DeliveryAddress(addressLine, city, region, postalCode));
  }
}
