import { HttpException } from '@nestjs/common';
import {
  type DomainError,
  infrastructureError,
  invalidInput,
  invalidState,
  notFound,
  outOfStock,
  paymentGatewayError,
} from '@/shared/domain-error';
import { err, ok } from '@/shared/result';
import { toHttpException, unwrapOrThrow } from './to-http-exception';

describe('toHttpException', () => {
  it.each<[DomainError, number]>([
    [invalidInput(['email has an invalid format']), 400],
    [notFound('Product', 'p-1'), 404],
    [outOfStock('p-1'), 409],
    [invalidState('bad state'), 409],
    [paymentGatewayError('UNAVAILABLE', 'down'), 502],
    [infrastructureError('db down'), 500],
  ])('maps %o to HTTP %i', (error, status) => {
    expect(toHttpException(error).getStatus()).toBe(status);
  });

  it('exposes validation details as the message', () => {
    expect(toHttpException(invalidInput(['a', 'b'])).getResponse()).toEqual({
      code: 'INVALID_INPUT',
      message: ['a', 'b'],
    });
  });

  it('hides infrastructure details', () => {
    expect(toHttpException(infrastructureError('table x failed')).getResponse()).toEqual({
      code: 'INFRASTRUCTURE_ERROR',
      message: 'Unexpected error',
    });
  });

  it('exposes the error message otherwise', () => {
    expect(toHttpException(notFound('Product', 'p-1')).getResponse()).toEqual({
      code: 'NOT_FOUND',
      message: 'Product p-1 not found',
    });
  });
});

describe('unwrapOrThrow', () => {
  it('returns the value of a success', () => {
    expect(unwrapOrThrow(ok(42))).toBe(42);
  });

  it('throws the mapped exception for a failure', () => {
    expect(() => unwrapOrThrow(err(notFound('Product', 'p-1')))).toThrow(HttpException);
  });
});
