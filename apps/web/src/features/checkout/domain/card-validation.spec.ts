import { type CardFormValues, validateCard } from './card-validation';
import { FieldError, hasErrors } from './field-error';

const NOW = new Date('2026-12-06T12:00:00');

const aCard = (overrides: Partial<CardFormValues> = {}): CardFormValues => ({
  number: '4242 4242 4242 4242',
  holder: 'Ana Gómez',
  expiry: '08/28',
  cvc: '123',
  ...overrides,
});

describe('validateCard', () => {
  it('accepts a valid VISA card', () => {
    const errors = validateCard(aCard(), NOW);

    expect(errors).toEqual({});
    expect(hasErrors(errors)).toBe(false);
  });

  it('accepts a MasterCard with a 4-digit CVC', () => {
    expect(validateCard(aCard({ number: '5555555555554444', cvc: '1234' }), NOW)).toEqual({});
  });

  it('requires every field', () => {
    const errors = validateCard({ number: '', holder: ' ', expiry: '', cvc: '' }, NOW);

    expect(errors).toEqual({
      number: FieldError.REQUIRED,
      holder: FieldError.REQUIRED,
      expiry: FieldError.REQUIRED,
      cvc: FieldError.REQUIRED,
    });
    expect(hasErrors(errors)).toBe(true);
  });

  it.each([
    ['too short', '4242 4242'],
    ['failing Luhn', '4242 4242 4242 4241'],
  ])('rejects a number %s', (_case, number) => {
    expect(validateCard(aCard({ number }), NOW)).toEqual({ number: FieldError.INVALID });
  });

  it('rejects brands other than VISA and MasterCard', () => {
    expect(validateCard(aCard({ number: '378282246310005' }), NOW)).toEqual({
      number: FieldError.UNSUPPORTED_BRAND,
    });
  });

  it('rejects malformed holder, expiry and CVC', () => {
    expect(validateCard(aCard({ holder: 'Ana1', expiry: '13/28', cvc: '12' }), NOW)).toEqual({
      holder: FieldError.INVALID,
      expiry: FieldError.INVALID,
      cvc: FieldError.INVALID,
    });
  });

  it('rejects an expired card', () => {
    expect(validateCard(aCard({ expiry: '11/26' }), NOW)).toEqual({ expiry: FieldError.EXPIRED });
  });
});
