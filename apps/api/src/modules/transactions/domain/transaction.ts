import type { DeliveryAddress } from '../../deliveries/domain/delivery';
import type { TransactionAmounts } from './amounts';

export type TransactionStatus = 'PENDING' | 'APPROVED' | 'DECLINED' | 'VOIDED' | 'ERROR';
export type FinalTransactionStatus = Exclude<TransactionStatus, 'PENDING'>;
export type FulfillmentStatus = 'FULFILLED' | 'OUT_OF_STOCK';
export type CardBrand = 'VISA' | 'MASTERCARD';

export interface CardSummary {
  brand: CardBrand;
  lastFour: string;
}

export interface Transaction {
  id: string;
  reference: string;
  productId: string;
  customerId: string;
  quantity: number;
  amounts: TransactionAmounts;
  currency: 'COP';
  status: TransactionStatus;
  card: CardSummary;
  deliveryAddress: DeliveryAddress;
  externalId?: string;
  statusMessage?: string;
  fulfillmentStatus?: FulfillmentStatus;
  deliveryId?: string;
  createdAt: string;
  updatedAt: string;
}

export type NewTransaction = Pick<
  Transaction,
  'productId' | 'customerId' | 'quantity' | 'amounts' | 'card' | 'deliveryAddress'
>;

export interface TransactionIdentity {
  id: string;
  reference: string;
}

export const isFinalStatus = (status: TransactionStatus): status is FinalTransactionStatus =>
  status !== 'PENDING';

export const createPendingTransaction = (
  data: NewTransaction,
  { id, reference }: TransactionIdentity,
  now: Date,
): Transaction => ({
  id,
  reference,
  ...data,
  currency: 'COP',
  status: 'PENDING',
  createdAt: now.toISOString(),
  updatedAt: now.toISOString(),
});

export const withExternalId = (
  transaction: Transaction,
  externalId: string,
  now: Date,
): Transaction => ({ ...transaction, externalId, updatedAt: now.toISOString() });

export const markFulfilled = (
  transaction: Transaction,
  deliveryId: string,
  now: Date,
): Transaction => ({
  ...transaction,
  fulfillmentStatus: 'FULFILLED',
  deliveryId,
  updatedAt: now.toISOString(),
});

export const markOutOfStock = (transaction: Transaction, now: Date): Transaction => ({
  ...transaction,
  fulfillmentStatus: 'OUT_OF_STOCK',
  updatedAt: now.toISOString(),
});
