import { TransactionStatus } from '@modules/transactions/domain/transaction.entity';
import { infrastructureError, invalidState, notFound } from '@shared/domain-error';
import { err, ok } from '@shared/result';
import { aProduct } from '@test/builders/product.builder';
import { aTransaction, EXTERNAL_ID, REFERENCE } from '@test/builders/transaction.builder';
import { InMemoryDeliveryRepository } from '@test/fakes/in-memory-delivery.repository';
import { InMemoryOrderFulfillment } from '@test/fakes/in-memory-order-fulfillment';
import { InMemoryProductRepository } from '@test/fakes/in-memory-product.repository';
import { InMemoryTransactionRepository } from '@test/fakes/in-memory-transaction.repository';
import { fixedClock, LATER, sequentialIds } from '@test/support/time';
import { FinalizeTransactionUseCase } from './finalize-transaction.use-case';
import { type PaymentEvent, ProcessPaymentEventUseCase } from './process-payment-event.use-case';

const pending = aTransaction().withExternalId().build();

const anEvent = (overrides: Partial<PaymentEvent> = {}): PaymentEvent => ({
  reference: REFERENCE,
  externalId: EXTERNAL_ID,
  status: TransactionStatus.DECLINED,
  amountInCents: pending.amounts.total.amountInCents,
  currency: 'COP',
  statusMessage: 'Fondos insuficientes',
  ...overrides,
});

const setup = () => {
  const products = new InMemoryProductRepository([aProduct().build()]);
  const transactions = new InMemoryTransactionRepository([pending]);
  const fulfillment = new InMemoryOrderFulfillment(
    products,
    transactions,
    new InMemoryDeliveryRepository(),
  );
  const finalize = new FinalizeTransactionUseCase(
    transactions,
    fulfillment,
    sequentialIds(),
    fixedClock(LATER),
  );
  return { transactions, useCase: new ProcessPaymentEventUseCase(transactions, finalize) };
};

describe('ProcessPaymentEventUseCase', () => {
  it('returns NOT_FOUND for an unknown reference', async () => {
    const { useCase } = setup();

    await expect(useCase.execute(anEvent({ reference: 'CS-UNKNOWN' }))).resolves.toEqual(
      err(notFound('Transaction', 'CS-UNKNOWN')),
    );
  });

  it('propagates infrastructure errors while loading the transaction', async () => {
    const { transactions, useCase } = setup();
    jest
      .spyOn(transactions, 'findByReference')
      .mockResolvedValueOnce(err(infrastructureError('down')));

    await expect(useCase.execute(anEvent())).resolves.toEqual(err(infrastructureError('down')));
  });

  it.each([
    ['amount', { amountInCents: 1 }],
    ['currency', { currency: 'USD' }],
  ])('rejects an event whose %s does not match the transaction', async (_field, overrides) => {
    const { useCase } = setup();

    await expect(useCase.execute(anEvent(overrides))).resolves.toEqual(
      err(invalidState('Payment event does not match the transaction')),
    );
  });

  it('ignores an event that is still PENDING', async () => {
    const { useCase } = setup();

    await expect(useCase.execute(anEvent({ status: TransactionStatus.PENDING }))).resolves.toEqual(
      ok(pending),
    );
  });

  it('finalizes the transaction with the event status', async () => {
    const { transactions, useCase } = setup();

    const result = await useCase.execute(anEvent());

    expect(result.ok && result.value.status).toBe(TransactionStatus.DECLINED);
    expect(transactions.get(pending.id)?.statusMessage).toBe('Fondos insuficientes');
  });
});
