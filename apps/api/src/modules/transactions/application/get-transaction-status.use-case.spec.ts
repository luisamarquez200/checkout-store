import {
  buildTransaction,
  mockPaymentGateway,
  mockTransactionRepository,
} from '../../../../test/fixtures/transactions';
import { infrastructureError, notFound, paymentGatewayError } from '../../../shared/domain-error';
import { err, ok } from '../../../shared/result';
import { GetTransactionStatusUseCase } from './get-transaction-status.use-case';

describe('GetTransactionStatusUseCase', () => {
  const pending = buildTransaction({ externalId: 'ext-1' });

  const setup = () => {
    const transactions = mockTransactionRepository();
    const paymentGateway = mockPaymentGateway();
    const finalizeTransaction = { execute: jest.fn() };
    transactions.findById.mockResolvedValue(ok(pending));
    const useCase = new GetTransactionStatusUseCase(
      transactions,
      paymentGateway,
      finalizeTransaction,
    );
    return { transactions, paymentGateway, finalizeTransaction, useCase };
  };

  it('returns NOT_FOUND when the transaction does not exist', async () => {
    const { transactions, useCase } = setup();
    transactions.findById.mockResolvedValue(ok(null));

    await expect(useCase.execute('missing')).resolves.toEqual(
      err(notFound('Transaction', 'missing')),
    );
  });

  it('propagates infrastructure errors', async () => {
    const { transactions, useCase } = setup();
    transactions.findById.mockResolvedValue(err(infrastructureError('db down')));

    await expect(useCase.execute(pending.id)).resolves.toEqual(err(infrastructureError('db down')));
  });

  it('returns a final transaction without asking the gateway', async () => {
    const { transactions, paymentGateway, useCase } = setup();
    const approved = buildTransaction({ status: 'APPROVED', externalId: 'ext-1' });
    transactions.findById.mockResolvedValue(ok(approved));

    await expect(useCase.execute(approved.id)).resolves.toEqual(ok(approved));
    expect(paymentGateway.getPayment).not.toHaveBeenCalled();
  });

  it('returns a pending transaction without external id as is', async () => {
    const { transactions, paymentGateway, useCase } = setup();
    const withoutExternalId = buildTransaction();
    transactions.findById.mockResolvedValue(ok(withoutExternalId));

    await expect(useCase.execute(withoutExternalId.id)).resolves.toEqual(ok(withoutExternalId));
    expect(paymentGateway.getPayment).not.toHaveBeenCalled();
  });

  it('keeps it pending when the gateway still reports PENDING', async () => {
    const { paymentGateway, finalizeTransaction, useCase } = setup();
    paymentGateway.getPayment.mockResolvedValue(ok({ externalId: 'ext-1', status: 'PENDING' }));

    await expect(useCase.execute(pending.id)).resolves.toEqual(ok(pending));
    expect(finalizeTransaction.execute).not.toHaveBeenCalled();
  });

  it('keeps it pending when the gateway cannot be reached', async () => {
    const { paymentGateway, finalizeTransaction, useCase } = setup();
    paymentGateway.getPayment.mockResolvedValue(err(paymentGatewayError('UNAVAILABLE', 'Timeout')));

    await expect(useCase.execute(pending.id)).resolves.toEqual(ok(pending));
    expect(finalizeTransaction.execute).not.toHaveBeenCalled();
  });

  it('finalizes the transaction when the gateway reports a final status', async () => {
    const { paymentGateway, finalizeTransaction, useCase } = setup();
    const declined = buildTransaction({ status: 'DECLINED', externalId: 'ext-1' });
    paymentGateway.getPayment.mockResolvedValue(
      ok({ externalId: 'ext-1', status: 'DECLINED', statusMessage: 'Insufficient funds' }),
    );
    finalizeTransaction.execute.mockResolvedValue(ok(declined));

    await expect(useCase.execute(pending.id)).resolves.toEqual(ok(declined));
    expect(paymentGateway.getPayment).toHaveBeenCalledWith('ext-1');
    expect(finalizeTransaction.execute).toHaveBeenCalledWith({
      transactionId: pending.id,
      status: 'DECLINED',
      externalId: 'ext-1',
      statusMessage: 'Insufficient funds',
    });
  });
});
