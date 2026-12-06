import type { InfrastructureError, NotFoundError } from '@shared/domain-error';
import type { Result } from '@shared/result';
import { type FulfillmentStatus, type Transaction, TransactionStatus } from './transaction.entity';

/** The state the stored transaction must still have for a write to apply. */
export interface ExpectedState {
  status: TransactionStatus;
  fulfillmentStatus: FulfillmentStatus | undefined;
}

export const PENDING_STATE: ExpectedState = {
  status: TransactionStatus.PENDING,
  fulfillmentStatus: undefined,
};
export const AWAITING_FULFILLMENT_STATE: ExpectedState = {
  status: TransactionStatus.APPROVED,
  fulfillmentStatus: undefined,
};

export type ConditionalSave =
  { saved: true; transaction: Transaction } | { saved: false; current: Transaction };

/** The transaction as stored after a conditional save, whether it applied or not. */
export const latestOf = (save: ConditionalSave): Transaction =>
  save.saved ? save.transaction : save.current;

/**
 * Writes are conditional on the stored state, so polling, the webhook and a late gateway
 * response can never overwrite each other's transitions.
 */
export interface TransactionRepositoryPort {
  create(transaction: Transaction): Promise<Result<Transaction, InfrastructureError>>;
  findById(id: string): Promise<Result<Transaction | null, InfrastructureError>>;
  findByReference(reference: string): Promise<Result<Transaction | null, InfrastructureError>>;
  saveIf(
    transaction: Transaction,
    expected: ExpectedState,
  ): Promise<Result<ConditionalSave, NotFoundError | InfrastructureError>>;
}
