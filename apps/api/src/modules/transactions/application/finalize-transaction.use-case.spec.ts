import {
  FulfillmentStatus,
  type Transaction,
  TransactionStatus,
} from '@modules/transactions/domain/transaction.entity';
import { DeliveryStatus } from '@modules/deliveries/domain/delivery.entity';
import { infrastructureError, notFound } from '@shared/domain-error';
import { err, ok } from '@shared/result';
import { DELIVERY_ID, TRANSACTION_ID } from '@test/builders/delivery.builder';
import { aProduct, PRODUCT_ID } from '@test/builders/product.builder';
import { aTransaction, EXTERNAL_ID } from '@test/builders/transaction.builder';
import { InMemoryDeliveryRepository } from '@test/fakes/in-memory-delivery.repository';
import { InMemoryOrderFulfillment } from '@test/fakes/in-memory-order-fulfillment';
import { InMemoryProductRepository } from '@test/fakes/in-memory-product.repository';
import { InMemoryTransactionRepository } from '@test/fakes/in-memory-transaction.repository';
import { fixedClock, LATER, sequentialIds } from '@test/support/time';
import { FinalizeTransactionUseCase } from './finalize-transaction.use-case';

const setup = (transaction: Transaction = aTransaction().withExternalId().build(), stock = 5) => {
  const products = new InMemoryProductRepository([aProduct().withStock(stock).build()]);
  const transactions = new InMemoryTransactionRepository([transaction]);
  const deliveries = new InMemoryDeliveryRepository();
  const fulfillment = new InMemoryOrderFulfillment(products, transactions, deliveries);
  const useCase = new FinalizeTransactionUseCase(
    transactions,
    fulfillment,
    sequentialIds(DELIVERY_ID),
    fixedClock(LATER),
  );
  return { products, transactions, deliveries, fulfillment, useCase };
};

const approve = { transactionId: TRANSACTION_ID, status: TransactionStatus.APPROVED };

describe('FinalizeTransactionUseCase', () => {
  it('returns NOT_FOUND when the transaction does not exist', async () => {
    const { useCase } = setup();

    const result = await useCase.execute({ ...approve, transactionId: 'missing' });

    expect(result).toEqual(err(notFound('Transaction', 'missing')));
  });

  it('propagates infrastructure errors while loading the transaction', async () => {
    const { transactions, useCase } = setup();
    jest.spyOn(transactions, 'findById').mockResolvedValueOnce(err(infrastructureError('down')));

    const result = await useCase.execute(approve);

    expect(result).toEqual(err(infrastructureError('down')));
  });

  it('declines a pending transaction without touching stock or deliveries', async () => {
    const { products, deliveries, useCase } = setup();

    const result = await useCase.execute({
      transactionId: TRANSACTION_ID,
      status: TransactionStatus.DECLINED,
      statusMessage: 'Insufficient funds',
    });

    expect(result.ok && result.value.status).toBe(TransactionStatus.DECLINED);
    expect(result.ok && result.value.statusMessage).toBe('Insufficient funds');
    expect(products.stockOf(PRODUCT_ID)).toBe(5);
    expect(deliveries.all()).toHaveLength(0);
  });

  it('fulfills an approval: decrements stock and creates the delivery', async () => {
    const { products, transactions, deliveries, useCase } = setup(
      aTransaction().withExternalId().withQuantity(2).build(),
    );

    const result = await useCase.execute(approve);

    expect(result.ok && result.value).toMatchObject({
      status: TransactionStatus.APPROVED,
      externalId: EXTERNAL_ID,
      fulfillmentStatus: FulfillmentStatus.FULFILLED,
      deliveryId: DELIVERY_ID,
      updatedAt: LATER,
    });
    expect(transactions.get(TRANSACTION_ID)?.fulfillmentStatus).toBe(FulfillmentStatus.FULFILLED);
    expect(products.stockOf(PRODUCT_ID)).toBe(3);
    expect(deliveries.all()).toEqual([
      expect.objectContaining({
        id: DELIVERY_ID,
        transactionId: TRANSACTION_ID,
        status: DeliveryStatus.PENDING,
      }),
    ]);
  });

  it('decrements stock only once when polling and the webhook both finalize', async () => {
    const { products, deliveries, useCase } = setup();

    await useCase.execute(approve);
    const second = await useCase.execute(approve);

    expect(second.ok && second.value.fulfillmentStatus).toBe(FulfillmentStatus.FULFILLED);
    expect(products.stockOf(PRODUCT_ID)).toBe(4);
    expect(deliveries.all()).toHaveLength(1);
  });

  it('returns the stored transaction when another caller won the conditional save', async () => {
    const { transactions, products, useCase } = setup();
    const winner = aTransaction().withStatus(TransactionStatus.DECLINED).build();
    jest.spyOn(transactions, 'saveIf').mockResolvedValueOnce(ok({ saved: false, current: winner }));

    const result = await useCase.execute(approve);

    expect(result).toEqual(ok(winner));
    expect(products.stockOf(PRODUCT_ID)).toBe(5);
  });

  it('propagates infrastructure errors while saving the final status', async () => {
    const { transactions, useCase } = setup();
    jest.spyOn(transactions, 'saveIf').mockResolvedValueOnce(err(infrastructureError('down')));

    const result = await useCase.execute(approve);

    expect(result).toEqual(err(infrastructureError('down')));
  });

  it('keeps the approval and flags OUT_OF_STOCK when stock ran out after the charge', async () => {
    const { products, deliveries, useCase } = setup(undefined, 0);

    const result = await useCase.execute(approve);

    expect(result.ok && result.value).toMatchObject({
      status: TransactionStatus.APPROVED,
      fulfillmentStatus: FulfillmentStatus.OUT_OF_STOCK,
      deliveryId: undefined,
    });
    expect(products.stockOf(PRODUCT_ID)).toBe(0);
    expect(deliveries.all()).toHaveLength(0);
  });

  it('propagates infrastructure errors from the fulfillment', async () => {
    const { fulfillment, useCase } = setup();
    jest.spyOn(fulfillment, 'fulfill').mockResolvedValueOnce(err(infrastructureError('down')));

    const result = await useCase.execute(approve);

    expect(result).toEqual(err(infrastructureError('down')));
  });

  it('propagates infrastructure errors while flagging OUT_OF_STOCK', async () => {
    const { transactions, useCase } = setup(undefined, 0);
    const saveIf = transactions.saveIf.bind(transactions);
    jest
      .spyOn(transactions, 'saveIf')
      .mockImplementationOnce(saveIf)
      .mockResolvedValueOnce(err(infrastructureError('down')));

    const result = await useCase.execute(approve);

    expect(result).toEqual(err(infrastructureError('down')));
  });
});
