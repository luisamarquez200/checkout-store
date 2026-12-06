import { HttpErrorKind } from '@/shared/lib/http-client';
import { CHECKOUT_TEXT, fieldErrorMessage, tokenizationErrorMessage } from './constants';
import { FieldError } from './domain/field-error';

describe('fieldErrorMessage', () => {
  it.each([
    ['cvc', FieldError.REQUIRED, CHECKOUT_TEXT.errors.required],
    ['expiry', FieldError.EXPIRED, CHECKOUT_TEXT.errors.expired],
    ['number', FieldError.UNSUPPORTED_BRAND, CHECKOUT_TEXT.errors.unsupportedBrand],
    ['email', FieldError.INVALID, CHECKOUT_TEXT.errors.invalid.email],
  ] as const)('explains a %s %s error', (field, error, message) => {
    expect(fieldErrorMessage(field, error)).toBe(message);
  });
});

describe('tokenizationErrorMessage', () => {
  it('blames the card data when the gateway rejects it', () => {
    expect(tokenizationErrorMessage({ kind: HttpErrorKind.HTTP, status: 422, messages: [] })).toBe(
      CHECKOUT_TEXT.errors.tokenizationRejected,
    );
  });

  it.each([
    { kind: HttpErrorKind.HTTP, status: 503, messages: [] },
    { kind: HttpErrorKind.TIMEOUT, messages: [] },
  ])('suggests a retry for $kind errors', (error) => {
    expect(tokenizationErrorMessage(error)).toBe(CHECKOUT_TEXT.errors.tokenizationUnavailable);
  });
});
