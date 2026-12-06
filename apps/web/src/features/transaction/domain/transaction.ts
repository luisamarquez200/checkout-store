import type { CardSummary } from '@/features/checkout';

export const TransactionStatus = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  DECLINED: 'DECLINED',
  VOIDED: 'VOIDED',
  ERROR: 'ERROR',
} as const;
export type TransactionStatus = (typeof TransactionStatus)[keyof typeof TransactionStatus];

export const FulfillmentStatus = { FULFILLED: 'FULFILLED', OUT_OF_STOCK: 'OUT_OF_STOCK' } as const;
export type FulfillmentStatus = (typeof FulfillmentStatus)[keyof typeof FulfillmentStatus];

export interface TransactionAmounts {
  productAmountInCents: number;
  baseFeeInCents: number;
  deliveryFeeInCents: number;
  totalInCents: number;
}

/** What the store shows about a transaction; amounts come from the backend. */
export interface Transaction {
  id: string;
  reference: string;
  productId: string;
  quantity: number;
  status: TransactionStatus;
  statusMessage?: string;
  currency: string;
  amounts: TransactionAmounts;
  card: CardSummary;
  fulfillmentStatus?: FulfillmentStatus;
}

export const isPending = (transaction: Pick<Transaction, 'status'>): boolean =>
  transaction.status === TransactionStatus.PENDING;
