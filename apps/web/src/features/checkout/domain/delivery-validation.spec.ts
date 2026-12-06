import { type DeliveryFormValues, validateDelivery } from './delivery-validation';
import { FieldError } from './field-error';

const aDelivery = (overrides: Partial<DeliveryFormValues> = {}): DeliveryFormValues => ({
  fullName: 'Ana Gómez',
  email: 'ana@example.com',
  phone: '3001234567',
  addressLine: 'Calle 10 # 20-30',
  city: 'Medellín',
  region: 'Antioquia',
  postalCode: '050021',
  ...overrides,
});

describe('validateDelivery', () => {
  it('accepts valid data, with or without postal code', () => {
    expect(validateDelivery(aDelivery())).toEqual({});
    expect(validateDelivery(aDelivery({ postalCode: '' }))).toEqual({});
  });

  it('requires the mandatory fields', () => {
    const empty = aDelivery({
      fullName: '',
      email: '',
      phone: '',
      addressLine: '',
      city: '',
      region: '',
    });

    expect(validateDelivery(empty)).toEqual({
      fullName: FieldError.REQUIRED,
      email: FieldError.REQUIRED,
      phone: FieldError.REQUIRED,
      addressLine: FieldError.REQUIRED,
      city: FieldError.REQUIRED,
      region: FieldError.REQUIRED,
    });
  });

  it('applies the same rules as the API', () => {
    const invalid = aDelivery({
      fullName: 'An',
      email: 'ana@',
      phone: '12',
      addressLine: 'Cra',
      city: 'M',
      region: 'x'.repeat(81),
      postalCode: '123',
    });

    expect(validateDelivery(invalid)).toEqual({
      fullName: FieldError.INVALID,
      email: FieldError.INVALID,
      phone: FieldError.INVALID,
      addressLine: FieldError.INVALID,
      city: FieldError.INVALID,
      region: FieldError.INVALID,
      postalCode: FieldError.INVALID,
    });
  });
});
