import { buildTransaction } from '../../../../test/fixtures/transactions';
import { createPendingTransaction, isFinalStatus, markFulfilled } from './transaction';

const NOW = new Date('2026-02-03T04:05:06.000Z');

describe('transaction', () => {
  it.each([
    ['PENDING', false],
    ['APPROVED', true],
    ['DECLINED', true],
    ['VOIDED', true],
    ['ERROR', true],
  ] as const)('isFinalStatus(%s) is %s', (status, expected) => {
    expect(isFinalStatus(status)).toBe(expected);
  });

  it('creates a pending COP transaction', () => {
    const { productId, customerId, quantity, amounts, card, deliveryAddress } = buildTransaction();

    const transaction = createPendingTransaction(
      { productId, customerId, quantity, amounts, card, deliveryAddress },
      { id: 'transaction-9', reference: 'CS-REF-9' },
      NOW,
    );

    expect(transaction).toEqual({
      id: 'transaction-9',
      reference: 'CS-REF-9',
      productId,
      customerId,
      quantity,
      amounts,
      card,
      deliveryAddress,
      currency: 'COP',
      status: 'PENDING',
      createdAt: NOW.toISOString(),
      updatedAt: NOW.toISOString(),
    });
  });

  it('marks the transaction as fulfilled with its delivery', () => {
    expect(markFulfilled(buildTransaction(), 'delivery-1', NOW)).toMatchObject({
      fulfillmentStatus: 'FULFILLED',
      deliveryId: 'delivery-1',
      updatedAt: NOW.toISOString(),
    });
  });
});
