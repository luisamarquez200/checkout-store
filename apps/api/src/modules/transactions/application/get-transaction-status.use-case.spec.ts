import {
  FulfillmentStatus,
  type Transaction,
  TransactionStatus,
} from '@modules/transactions/domain/transaction.entity';
import { infrastructureError, notFound, PaymentGatewayErrorKind } from '@shared/domain-error';
import { err, ok } from '@shared/result';
import { TRANSACTION_ID } from '@test/builders/delivery.builder';
import { aProduct } from '@test/builders/product.builder';
import { aTransaction, EXTERNAL_ID, REFERENCE } from '@test/builders/transaction.builder';
import { FakePaymentGateway } from '@test/fakes/fake-payment-gateway';
import { InMemoryDeliveryRepository } from '@test/fakes/in-memory-delivery.repository';
import { InMemoryOrderFulfillment } from '@test/fakes/in-memory-order-fulfillment';
import { InMemoryProductRepository } from '@test/fakes/in-memory-product.repository';
import { InMemoryTransactionRepository } from '@test/fakes/in-memory-transaction.repository';
import { fixedClock, LATER, sequentialIds } from '@test/support/time';
import { FinalizeTransactionUseCase } from './finalize-transaction.use-case';
import { GetTransactionStatusUseCase } from './get-transaction-status.use-case';

const setup = (transaction: Transaction = aTransaction().withExternalId().build()) => {
  const products = new InMemoryProductRepository([aProduct().build()]);
  const transactions = new InMemoryTransactionRepository([transaction]);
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
  const gateway = new FakePaymentGateway();
  const useCase = new GetTransactionStatusUseCase(transactions, gateway, finalize);
  return { transactions, gateway, useCase };
};

describe('GetTransactionStatusUseCase', () => {
  it('returns NOT_FOUND when the transaction does not exist', async () => {
    const { useCase } = setup();

    await expect(useCase.execute('missing')).resolves.toEqual(
      err(notFound('Transaction', 'missing')),
    );
  });

  it('propagates infrastructure errors while loading the transaction', async () => {
    const { transactions, useCase } = setup();
    jest.spyOn(transactions, 'findById').mockResolvedValueOnce(err(infrastructureError('down')));

    await expect(useCase.execute(TRANSACTION_ID)).resolves.toEqual(
      err(infrastructureError('down')),
    );
  });

  it('returns a final transaction without asking the gateway', async () => {
    const approved = aTransaction().approved().build();
    const { gateway, useCase } = setup(approved);
    const getPayment = jest.spyOn(gateway, 'getPayment');

    await expect(useCase.execute(TRANSACTION_ID)).resolves.toEqual(ok(approved));
    expect(getPayment).not.toHaveBeenCalled();
  });

  it('keeps it PENDING while the gateway still reports it pending', async () => {
    const { useCase } = setup();

    const result = await useCase.execute(TRANSACTION_ID);

    expect(result.ok && result.value.status).toBe(TransactionStatus.PENDING);
  });

  it('keeps it PENDING when the gateway cannot be reached', async () => {
    const { gateway, useCase } = setup();
    gateway.failWith(PaymentGatewayErrorKind.UNAVAILABLE);

    const result = await useCase.execute(TRANSACTION_ID);

    expect(result.ok && result.value.status).toBe(TransactionStatus.PENDING);
  });

  it('finalizes the transaction when the gateway reports a final status', async () => {
    const { gateway, useCase } = setup();
    gateway.answerWithStatus(TransactionStatus.APPROVED, 'Aprobada');

    const result = await useCase.execute(TRANSACTION_ID);

    expect(result.ok && result.value).toMatchObject({
      status: TransactionStatus.APPROVED,
      statusMessage: 'Aprobada',
      fulfillmentStatus: FulfillmentStatus.FULFILLED,
    });
  });

  describe('when the creation response was lost (no external id)', () => {
    const withoutExternalId = () => setup(aTransaction().build());

    it('searches the payment by reference instead of by id', async () => {
      const { gateway, useCase } = withoutExternalId();
      const getPayment = jest.spyOn(gateway, 'getPayment');

      await useCase.execute(TRANSACTION_ID);

      expect(gateway.searchedReferences).toEqual([REFERENCE]);
      expect(getPayment).not.toHaveBeenCalled();
    });

    it('finalizes it with the external id of the payment found', async () => {
      const { gateway, useCase } = withoutExternalId();
      gateway.answerSearchWith(
        ok({
          externalId: EXTERNAL_ID,
          status: TransactionStatus.DECLINED,
          statusMessage: 'Fondos',
        }),
      );

      const result = await useCase.execute(TRANSACTION_ID);

      expect(result.ok && result.value).toMatchObject({
        status: TransactionStatus.DECLINED,
        externalId: EXTERNAL_ID,
        statusMessage: 'Fondos',
      });
    });

    it('keeps it PENDING when the gateway has no payment with that reference', async () => {
      const pending = aTransaction().build();
      const { useCase } = setup(pending);

      await expect(useCase.execute(TRANSACTION_ID)).resolves.toEqual(ok(pending));
    });

    it('keeps it PENDING when the payment found is still pending', async () => {
      const { gateway, useCase } = withoutExternalId();
      gateway.answerSearchWith(ok({ externalId: EXTERNAL_ID, status: TransactionStatus.PENDING }));

      const result = await useCase.execute(TRANSACTION_ID);

      expect(result.ok && result.value.status).toBe(TransactionStatus.PENDING);
    });

    it('keeps it PENDING when the search fails', async () => {
      const { gateway, useCase } = withoutExternalId();
      gateway.failWith(PaymentGatewayErrorKind.UNAVAILABLE);

      const result = await useCase.execute(TRANSACTION_ID);

      expect(result.ok && result.value.status).toBe(TransactionStatus.PENDING);
    });
  });
});
