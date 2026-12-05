import {
  buildTransaction,
  mockTransactionRepository,
} from '../../../../test/fixtures/transactions';
import { infrastructureError, invalidState, notFound } from '../../../shared/domain-error';
import { err, ok } from '../../../shared/result';
import { type PaymentEvent, ProcessPaymentEventUseCase } from './process-payment-event.use-case';

describe('ProcessPaymentEventUseCase', () => {
  const pending = buildTransaction();

  const buildEvent = (overrides: Partial<PaymentEvent> = {}): PaymentEvent => ({
    reference: pending.reference,
    externalId: 'ext-1',
    status: 'APPROVED',
    amountInCents: pending.amounts.totalInCents,
    currency: 'COP',
    statusMessage: 'OK',
    ...overrides,
  });

  const setup = () => {
    const transactions = mockTransactionRepository();
    const finalizeTransaction = { execute: jest.fn() };
    transactions.findByReference.mockResolvedValue(ok(pending));
    const useCase = new ProcessPaymentEventUseCase(transactions, finalizeTransaction);
    return { transactions, finalizeTransaction, useCase };
  };

  it('finalizes the transaction found by reference', async () => {
    const { transactions, finalizeTransaction, useCase } = setup();
    const approved = buildTransaction({ status: 'APPROVED', externalId: 'ext-1' });
    finalizeTransaction.execute.mockResolvedValue(ok(approved));

    await expect(useCase.execute(buildEvent())).resolves.toEqual(ok(approved));
    expect(transactions.findByReference).toHaveBeenCalledWith(pending.reference);
    expect(finalizeTransaction.execute).toHaveBeenCalledWith({
      transactionId: pending.id,
      status: 'APPROVED',
      externalId: 'ext-1',
      statusMessage: 'OK',
    });
  });

  it('ignores non final events', async () => {
    const { finalizeTransaction, useCase } = setup();

    await expect(useCase.execute(buildEvent({ status: 'PENDING' }))).resolves.toEqual(ok(pending));
    expect(finalizeTransaction.execute).not.toHaveBeenCalled();
  });

  it.each([
    ['amount', { amountInCents: 1 }],
    ['currency', { currency: 'USD' }],
  ])('rejects events whose %s does not match the transaction', async (_field, overrides) => {
    const { finalizeTransaction, useCase } = setup();

    await expect(useCase.execute(buildEvent(overrides))).resolves.toEqual(
      err(invalidState('Payment event does not match the transaction')),
    );
    expect(finalizeTransaction.execute).not.toHaveBeenCalled();
  });

  it('returns NOT_FOUND for an unknown reference', async () => {
    const { transactions, useCase } = setup();
    transactions.findByReference.mockResolvedValue(ok(null));

    await expect(useCase.execute(buildEvent({ reference: 'unknown' }))).resolves.toEqual(
      err(notFound('Transaction', 'unknown')),
    );
  });

  it('propagates infrastructure errors', async () => {
    const { transactions, useCase } = setup();
    transactions.findByReference.mockResolvedValue(err(infrastructureError('db down')));

    await expect(useCase.execute(buildEvent())).resolves.toEqual(
      err(infrastructureError('db down')),
    );
  });
});
