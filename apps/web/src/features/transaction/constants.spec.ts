import { HttpErrorKind } from '@/shared/lib/http-client';
import { paymentErrorMessage, TRANSACTION_TEXT } from './constants';

const httpError = (status: number) => ({ kind: HttpErrorKind.HTTP, status, messages: [] });

describe('paymentErrorMessage', () => {
  it.each([
    [httpError(409), TRANSACTION_TEXT.paymentErrors.outOfStock],
    [httpError(400), TRANSACTION_TEXT.paymentErrors.invalid],
    [httpError(502), TRANSACTION_TEXT.paymentErrors.unavailable],
    [{ kind: HttpErrorKind.TIMEOUT, messages: [] }, TRANSACTION_TEXT.paymentErrors.unavailable],
  ])('explains %o', (error, message) => {
    expect(paymentErrorMessage(error)).toBe(message);
  });
});
