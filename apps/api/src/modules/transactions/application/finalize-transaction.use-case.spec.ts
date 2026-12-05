import { buildDelivery, mockDeliveryRepository } from '../../../../test/fixtures/deliveries';
import { buildProduct, mockProductRepository } from '../../../../test/fixtures/products';
import { NOW, fixedClock, sequentialIds } from '../../../../test/fixtures/shared';
import {
  buildTransaction,
  mockTransactionRepository,
} from '../../../../test/fixtures/transactions';
import { infrastructureError, notFound, outOfStock } from '../../../shared/domain-error';
import { err, ok } from '../../../shared/result';
import type { Transaction } from '../domain/transaction';
import { FinalizeTransactionUseCase } from './finalize-transaction.use-case';

describe('FinalizeTransactionUseCase', () => {
  const setup = () => {
    const transactions = mockTransactionRepository();
    const products = mockProductRepository();
    const deliveries = mockDeliveryRepository();
    transactions.save.mockImplementation(async (transaction: Transaction) => ok(transaction));
    deliveries.save.mockImplementation(async (delivery) => ok(delivery));
    products.decrementStock.mockResolvedValue(ok(buildProduct({ stock: 4 })));
    const useCase = new FinalizeTransactionUseCase(
      transactions,
      products,
      deliveries,
      sequentialIds('delivery-1'),
      fixedClock(),
    );
    return { transactions, products, deliveries, useCase };
  };

  const approved = buildTransaction({ status: 'APPROVED', externalId: 'ext-1', quantity: 2 });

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
    'does not touch stock when the transaction ends %s',
    async (status) => {
      const { transactions, products, deliveries, useCase } = setup();
      const finalized = buildTransaction({ status });
      transactions.finalizeIfPending.mockResolvedValue(
        ok({ transitioned: true, transaction: finalized }),
      );

      await expect(useCase.execute({ transactionId: finalized.id, status })).resolves.toEqual(
        ok(finalized),
      );
      expect(products.decrementStock).not.toHaveBeenCalled();
      expect(deliveries.save).not.toHaveBeenCalled();
    },
  );

  it('is idempotent: an already final transaction is returned without side effects', async () => {
    const { transactions, products, deliveries, useCase } = setup();
    transactions.finalizeIfPending.mockResolvedValue(
      ok({ transitioned: false, transaction: approved }),
    );

    await expect(
      useCase.execute({ transactionId: approved.id, status: 'APPROVED' }),
    ).resolves.toEqual(ok(approved));
    expect(products.decrementStock).not.toHaveBeenCalled();
    expect(deliveries.save).not.toHaveBeenCalled();
    expect(transactions.save).not.toHaveBeenCalled();
  });

  it('decrements stock, creates the delivery and marks it fulfilled on approval', async () => {
    const { transactions, products, deliveries, useCase } = setup();
    transactions.finalizeIfPending.mockResolvedValue(
      ok({ transitioned: true, transaction: approved }),
    );

    const result = await useCase.execute({ transactionId: approved.id, status: 'APPROVED' });

    expect(products.decrementStock).toHaveBeenCalledWith('product-1', 2);
    expect(deliveries.save).toHaveBeenCalledWith(
      buildDelivery({ quantity: 2, createdAt: NOW.toISOString() }),
    );
    expect(result).toEqual(
      ok({
        ...approved,
        fulfillmentStatus: 'FULFILLED',
        deliveryId: 'delivery-1',
        updatedAt: NOW.toISOString(),
      }),
    );
  });

  it('keeps the approval but flags OUT_OF_STOCK when stock ran out meanwhile', async () => {
    const { transactions, products, deliveries, useCase } = setup();
    transactions.finalizeIfPending.mockResolvedValue(
      ok({ transitioned: true, transaction: approved }),
    );
    products.decrementStock.mockResolvedValue(err(outOfStock('product-1')));

    const result = await useCase.execute({ transactionId: approved.id, status: 'APPROVED' });

    expect(result).toEqual(
      ok({ ...approved, fulfillmentStatus: 'OUT_OF_STOCK', updatedAt: NOW.toISOString() }),
    );
    expect(deliveries.save).not.toHaveBeenCalled();
  });

  it('propagates infrastructure errors while decrementing stock', async () => {
    const { transactions, products, useCase } = setup();
    transactions.finalizeIfPending.mockResolvedValue(
      ok({ transitioned: true, transaction: approved }),
    );
    products.decrementStock.mockResolvedValue(err(infrastructureError('db down')));

    await expect(
      useCase.execute({ transactionId: approved.id, status: 'APPROVED' }),
    ).resolves.toEqual(err(infrastructureError('db down')));
  });

  it('propagates infrastructure errors while saving the delivery', async () => {
    const { transactions, deliveries, useCase } = setup();
    transactions.finalizeIfPending.mockResolvedValue(
      ok({ transitioned: true, transaction: approved }),
    );
    deliveries.save.mockResolvedValue(err(infrastructureError('db down')));

    await expect(
      useCase.execute({ transactionId: approved.id, status: 'APPROVED' }),
    ).resolves.toEqual(err(infrastructureError('db down')));
    expect(transactions.save).not.toHaveBeenCalled();
  });

  it('propagates errors from the conditional transition', async () => {
    const { transactions, useCase } = setup();
    transactions.finalizeIfPending.mockResolvedValue(err(notFound('Transaction', 'missing')));

    await expect(
      useCase.execute({ transactionId: 'missing', status: 'APPROVED' }),
    ).resolves.toEqual(err(notFound('Transaction', 'missing')));
  });
});
