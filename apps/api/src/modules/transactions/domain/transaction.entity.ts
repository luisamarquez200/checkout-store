import { type InvalidStateError, invalidState } from '@shared/domain-error';
import type { Quantity } from '@shared/domain/quantity.value-object';
import { err, ok, type Result } from '@shared/result';
import type { DeliveryAddress } from '@modules/deliveries';
import type { CardSummary } from './card-summary.value-object';
import type { TransactionAmounts } from './transaction-amounts.value-object';
import type { TransactionReference } from './transaction-reference.value-object';

export const TransactionStatus = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  DECLINED: 'DECLINED',
  VOIDED: 'VOIDED',
  ERROR: 'ERROR',
} as const;
export type TransactionStatus = (typeof TransactionStatus)[keyof typeof TransactionStatus];
export type FinalTransactionStatus = Exclude<TransactionStatus, typeof TransactionStatus.PENDING>;

export const FulfillmentStatus = { FULFILLED: 'FULFILLED', OUT_OF_STOCK: 'OUT_OF_STOCK' } as const;
export type FulfillmentStatus = (typeof FulfillmentStatus)[keyof typeof FulfillmentStatus];

export const isFinalStatus = (status: TransactionStatus): status is FinalTransactionStatus =>
  status !== TransactionStatus.PENDING;

export interface TransactionProps {
  id: string;
  reference: TransactionReference;
  productId: string;
  customerId: string;
  quantity: Quantity;
  amounts: TransactionAmounts;
  status: TransactionStatus;
  card: CardSummary;
  deliveryAddress: DeliveryAddress;
  externalId?: string;
  statusMessage?: string;
  fulfillmentStatus?: FulfillmentStatus;
  deliveryId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export type NewTransaction = Omit<
  TransactionProps,
  | 'status'
  | 'externalId'
  | 'statusMessage'
  | 'fulfillmentStatus'
  | 'deliveryId'
  | 'createdAt'
  | 'updatedAt'
>;

export interface FinalStatusChange {
  status: FinalTransactionStatus;
  externalId?: string;
  statusMessage?: string;
}

export class Transaction {
  readonly id: string;
  readonly reference: TransactionReference;
  readonly productId: string;
  readonly customerId: string;
  readonly quantity: Quantity;
  readonly amounts: TransactionAmounts;
  readonly status: TransactionStatus;
  readonly card: CardSummary;
  readonly deliveryAddress: DeliveryAddress;
  readonly externalId?: string;
  readonly statusMessage?: string;
  readonly fulfillmentStatus?: FulfillmentStatus;
  readonly deliveryId?: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;

  private constructor(props: TransactionProps) {
    this.id = props.id;
    this.reference = props.reference;
    this.productId = props.productId;
    this.customerId = props.customerId;
    this.quantity = props.quantity;
    this.amounts = props.amounts;
    this.status = props.status;
    this.card = props.card;
    this.deliveryAddress = props.deliveryAddress;
    this.externalId = props.externalId;
    this.statusMessage = props.statusMessage;
    this.fulfillmentStatus = props.fulfillmentStatus;
    this.deliveryId = props.deliveryId;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
    Object.freeze(this);
  }

  /** Every transaction starts PENDING until the gateway settles the payment. */
  static create(data: NewTransaction, now: Date): Transaction {
    return new Transaction({
      ...data,
      status: TransactionStatus.PENDING,
      createdAt: now,
      updatedAt: now,
    });
  }

  /** Rebuilds a persisted transaction; its data was validated when it was read. */
  static restore(props: TransactionProps): Transaction {
    return new Transaction(props);
  }

  get isPending(): boolean {
    return this.status === TransactionStatus.PENDING;
  }

  get isAwaitingFulfillment(): boolean {
    return this.status === TransactionStatus.APPROVED && this.fulfillmentStatus === undefined;
  }

  attachExternalId(externalId: string, now: Date): Result<Transaction, InvalidStateError> {
    if (!this.isPending) return err(invalidState('Only a pending transaction can be updated'));
    return ok(this.with({ externalId, updatedAt: now }));
  }

  finalize(change: FinalStatusChange, now: Date): Result<Transaction, InvalidStateError> {
    if (!this.isPending) return err(invalidState(`Transaction ${this.id} is already final`));
    return ok(
      this.with({
        status: change.status,
        externalId: change.externalId ?? this.externalId,
        statusMessage: change.statusMessage,
        updatedAt: now,
      }),
    );
  }

  markFulfilled(deliveryId: string, now: Date): Result<Transaction, InvalidStateError> {
    if (!this.isAwaitingFulfillment) {
      return err(invalidState('Only an approved, unfulfilled transaction can be fulfilled'));
    }
    return ok(
      this.with({ fulfillmentStatus: FulfillmentStatus.FULFILLED, deliveryId, updatedAt: now }),
    );
  }

  markOutOfStock(now: Date): Result<Transaction, InvalidStateError> {
    if (!this.isAwaitingFulfillment) {
      return err(invalidState('Only an approved, unfulfilled transaction can be out of stock'));
    }
    return ok(this.with({ fulfillmentStatus: FulfillmentStatus.OUT_OF_STOCK, updatedAt: now }));
  }

  private with(changes: Partial<TransactionProps>): Transaction {
    return new Transaction({ ...this.toProps(), ...changes });
  }

  private toProps(): TransactionProps {
    return {
      id: this.id,
      reference: this.reference,
      productId: this.productId,
      customerId: this.customerId,
      quantity: this.quantity,
      amounts: this.amounts,
      status: this.status,
      card: this.card,
      deliveryAddress: this.deliveryAddress,
      externalId: this.externalId,
      statusMessage: this.statusMessage,
      fulfillmentStatus: this.fulfillmentStatus,
      deliveryId: this.deliveryId,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}
