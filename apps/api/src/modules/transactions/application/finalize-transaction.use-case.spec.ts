import { buildDelivery } from '../../../../test/fixtures/deliveries';
import { NOW, fixedClock, sequentialIds } from '../../../../test/fixtures/shared';
import {
  buildTransaction,
  mockOrderFulfillment,
  mockTransactionRepository,
} from '../../../../test/fixtures/transactions';
import { infrastructureError, notFound, outOfStock } from '../../../shared/domain-error';
import { err, ok } from '../../../shared/result';
import { FinalizeTransactionUseCase } from './finalize-transaction.use-case';

describe('FinalizeTransactionUseCase', () => {
  const approved = buildTransaction({ status: 'APPROVED', externalId: 'ext-1', quantity: 2 });
  const fulfilled = {
    ...approved,
    fulfillmentStatus: 'FULFILLED' as const,
    deliveryId: 'delivery-1',
    updatedAt: NOW.toISOString(),
  };

  const setup = () => {
    const transactions = mockTransactionRepository();
    const fulfillment = mockOrderFulfillment();
    fulfillment.fulfill.mockImplementation(async ({ transaction }) => ok(transaction));
    const useCase = new FinalizeTransactionUseCase(
      transactions,
      fulfillment,
      sequentialIds('delivery-1'),
      fixedClock(),
    );
    return { transactions, fulfillment, useCase };
  };

  it('applies the final status only while the transaction is pending', async () => {
    const { transactions, useCase } = setup();
    transactions.finalizeIfPending.mockResolvedValue(
      ok({ transitioned: true, transaction: buildTransaction({ status: 'DECLINED' }) }),
    );

    await useCase.execute({
      transactionId: 'transaction-1',
      status: 'DECLINED',
      externalId: 'ext-1',
      statusMessage: 'Insufficient funds',
    });

    expect(transactions.finalizeIfPending).toHaveBeenCalledWith('transaction-1', {
      status: 'DECLINED',
      externalId: 'ext-1',
      statusMessage: 'Insufficient funds',
      updatedAt: NOW.toISOString(),
    });
  });

  it.each(['DECLINED', 'VOIDED', 'ERROR'] as const)(
    'does not fulfill when the transaction ends %s',
    async (status) => {
      const { transactions, fulfillment, useCase } = setup();
      const finalized = buildTransaction({ status });
      transactions.finalizeIfPending.mockResolvedValue(
        ok({ transitioned: true, transaction: finalized }),
      );

      await expect(useCase.execute({ transactionId: finalized.id, status })).resolves.toEqual(
        ok(finalized),
      );
      expect(fulfillment.fulfill).not.toHaveBeenCalled();
    },
  );

  it('is idempotent: an already final transaction is returned without side effects', async () => {
    const { transactions, fulfillment, useCase } = setup();
    transactions.finalizeIfPending.mockResolvedValue(
      ok({ transitioned: false, transaction: approved }),
    );

    await expect(
      useCase.execute({ transactionId: approved.id, status: 'APPROVED' }),
    ).resolves.toEqual(ok(approved));
    expect(fulfillment.fulfill).not.toHaveBeenCalled();
    expect(transactions.markOutOfStock).not.toHaveBeenCalled();
  });

  it('fulfills an approval with its delivery in a single atomic step', async () => {
    const { transactions, fulfillment, useCase } = setup();
    transactions.finalizeIfPending.mockResolvedValue(
      ok({ transitioned: true, transaction: approved }),
    );

    const result = await useCase.execute({ transactionId: approved.id, status: 'APPROVED' });

    expect(fulfillment.fulfill).toHaveBeenCalledWith({
      transaction: fulfilled,
      delivery: buildDelivery({ quantity: 2, createdAt: NOW.toISOString() }),
    });
    expect(result).toEqual(ok(fulfilled));
  });

  it('keeps the approval but flags OUT_OF_STOCK when stock ran out meanwhile', async () => {
    const { transactions, fulfillment, useCase } = setup();
    const flagged = { ...approved, fulfillmentStatus: 'OUT_OF_STOCK' as const };
    transactions.finalizeIfPending.mockResolvedValue(
      ok({ transitioned: true, transaction: approved }),
    );
    fulfillment.fulfill.mockResolvedValue(err(outOfStock('product-1')));
    transactions.markOutOfStock.mockResolvedValue(ok(flagged));

    await expect(
      useCase.execute({ transactionId: approved.id, status: 'APPROVED' }),
    ).resolves.toEqual(ok(flagged));
    expect(transactions.markOutOfStock).toHaveBeenCalledWith(approved.id, NOW.toISOString());
  });

  it('propagates infrastructure errors from the fulfillment', async () => {
    const { transactions, fulfillment, useCase } = setup();
    transactions.finalizeIfPending.mockResolvedValue(
      ok({ transitioned: true, transaction: approved }),
    );
    fulfillment.fulfill.mockResolvedValue(err(infrastructureError('db down')));

    await expect(
      useCase.execute({ transactionId: approved.id, status: 'APPROVED' }),
    ).resolves.toEqual(err(infrastructureError('db down')));
    expect(transactions.markOutOfStock).not.toHaveBeenCalled();
  });

  it('propagates errors from the conditional transition', async () => {
    const { transactions, useCase } = setup();
    transactions.finalizeIfPending.mockResolvedValue(err(notFound('Transaction', 'missing')));

    await expect(
      useCase.execute({ transactionId: 'missing', status: 'APPROVED' }),
    ).resolves.toEqual(err(notFound('Transaction', 'missing')));
  });
});
