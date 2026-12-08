import {
  infrastructureError,
  invalidInput,
  invalidState,
  notFound,
  outOfStock,
  paymentGatewayError,
} from './domain-error';

describe('domain errors', () => {
  it('builds each error with its discriminant', () => {
    expect(invalidInput(['email is invalid'])).toEqual({
      type: 'INVALID_INPUT',
      message: 'Invalid input',
      details: ['email is invalid'],
    });
    expect(notFound('Product', 'p-1')).toEqual({
      type: 'NOT_FOUND',
      message: 'Product p-1 not found',
    });
    expect(outOfStock('p-1')).toEqual({
      type: 'OUT_OF_STOCK',
      message: 'Product p-1 does not have enough stock',
    });
    expect(invalidState('bad')).toEqual({ type: 'INVALID_STATE', message: 'bad' });
    expect(paymentGatewayError('REJECTED', 'declined')).toEqual({
      type: 'PAYMENT_GATEWAY_ERROR',
      kind: 'REJECTED',
      message: 'declined',
    });
    expect(infrastructureError('db down')).toEqual({
      type: 'INFRASTRUCTURE_ERROR',
      message: 'db down',
    });
  });
});
