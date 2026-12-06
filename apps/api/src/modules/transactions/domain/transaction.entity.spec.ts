import { invalidState } from '@shared/domain-error';
import { err } from '@shared/result';
import { DELIVERY_ID } from '@test/builders/delivery.builder';
import { aTransaction } from '@test/builders/transaction.builder';
import { LATER, NOW } from '@test/support/time';
import { unwrap } from '@test/support/unwrap';
import {
  FulfillmentStatus,
  isFinalStatus,
  Transaction,
  TransactionStatus,
} from './transaction.entity';
import { latestOf } from './transaction-repository.port';

describe('Transaction', () => {
  const pending = aTransaction().build();

  it('starts PENDING with both dates at creation time', () => {
    const data = {
      id: pending.id,
      reference: pending.reference,
      productId: pending.productId,
      customerId: pending.customerId,
      quantity: pending.quantity,
      amounts: pending.amounts,
      card: pending.card,
      deliveryAddress: pending.deliveryAddress,
    };

    const created = Transaction.create(data, LATER);

    expect(created).toMatchObject({
      status: TransactionStatus.PENDING,
      createdAt: LATER,
      updatedAt: LATER,
    });
  });

  it('is immutable: transitions return a new transaction', () => {
    const finalized = unwrap(pending.finalize({ status: TransactionStatus.DECLINED }, LATER));

    expect(Object.isFrozen(pending)).toBe(true);
    expect(pending.status).toBe(TransactionStatus.PENDING);
    expect(finalized.status).toBe(TransactionStatus.DECLINED);
  });

  describe('attachExternalId', () => {
    it('stores the gateway id while pending', () => {
      const updated = unwrap(pending.attachExternalId('ext-9', LATER));

      expect(updated).toMatchObject({ externalId: 'ext-9', updatedAt: LATER, createdAt: NOW });
    });

    it('refuses once the transaction is final', () => {
      expect(aTransaction().approved().build().attachExternalId('ext-9', LATER)).toEqual(
        err(invalidState('Only a pending transaction can be updated')),
      );
    });
  });

  describe('finalize', () => {
    it('keeps the known external id when the change does not bring one', () => {
      const withId = aTransaction().withExternalId('ext-1').build();

      const finalized = unwrap(
        withId.finalize({ status: TransactionStatus.ERROR, statusMessage: 'Rejected' }, LATER),
      );

      expect(finalized).toMatchObject({ externalId: 'ext-1', statusMessage: 'Rejected' });
    });

    it('refuses to finalize twice', () => {
      const approved = aTransaction().approved().build();

      expect(approved.finalize({ status: TransactionStatus.DECLINED }, LATER)).toEqual(
        err(invalidState(`Transaction ${approved.id} is already final`)),
      );
    });
  });

  describe('fulfillment', () => {
    it('is awaiting fulfillment only when approved and not yet fulfilled', () => {
      expect(pending.isAwaitingFulfillment).toBe(false);
      expect(aTransaction().approved().build().isAwaitingFulfillment).toBe(true);
      expect(aTransaction().fulfilled(DELIVERY_ID).build().isAwaitingFulfillment).toBe(false);
    });

    it('marks an approved transaction as fulfilled with its delivery', () => {
      const fulfilled = unwrap(aTransaction().approved().build().markFulfilled(DELIVERY_ID, LATER));

      expect(fulfilled).toMatchObject({
        fulfillmentStatus: FulfillmentStatus.FULFILLED,
        deliveryId: DELIVERY_ID,
      });
    });

    it('marks an approved transaction as out of stock', () => {
      const flagged = unwrap(aTransaction().approved().build().markOutOfStock(LATER));

      expect(flagged.fulfillmentStatus).toBe(FulfillmentStatus.OUT_OF_STOCK);
    });

    it('refuses to fulfill or flag a transaction that is not awaiting fulfillment', () => {
      expect(pending.markFulfilled(DELIVERY_ID, LATER)).toEqual(
        err(invalidState('Only an approved, unfulfilled transaction can be fulfilled')),
      );
      expect(pending.markOutOfStock(LATER)).toEqual(
        err(invalidState('Only an approved, unfulfilled transaction can be out of stock')),
      );
    });
  });

  it('tells final statuses apart from PENDING', () => {
    expect(isFinalStatus(TransactionStatus.PENDING)).toBe(false);
    expect(isFinalStatus(TransactionStatus.VOIDED)).toBe(true);
  });

  it('reads the stored transaction from a conditional save either way', () => {
    const approved = aTransaction().approved().build();

    expect(latestOf({ saved: true, transaction: approved })).toBe(approved);
    expect(latestOf({ saved: false, current: pending })).toBe(pending);
  });
});
