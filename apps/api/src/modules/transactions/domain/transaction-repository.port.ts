import type { InfrastructureError, NotFoundError } from '../../../shared/domain-error';
import type { Result } from '../../../shared/result';
import type { FinalTransactionStatus, Transaction } from './transaction';

export interface FinalStatusChange {
  status: FinalTransactionStatus;
  externalId?: string;
  statusMessage?: string;
  updatedAt: string;
}

export interface FinalizeOutcome {
  /** False when the transaction was already final: nothing was written. */
  transitioned: boolean;
  transaction: Transaction;
}

/**
 * Every write is conditional on the current status, so a late writer can never overwrite a
 * transaction that polling or the webhook already finalized.
 */
export interface TransactionRepositoryPort {
  create(transaction: Transaction): Promise<Result<Transaction, InfrastructureError>>;
  findById(id: string): Promise<Result<Transaction | null, InfrastructureError>>;
  findByReference(reference: string): Promise<Result<Transaction | null, InfrastructureError>>;
  /** Stores the gateway id only while PENDING; returns the current transaction either way. */
  attachExternalId(
    id: string,
    externalId: string,
    updatedAt: string,
  ): Promise<Result<Transaction, NotFoundError | InfrastructureError>>;
  /** Applies the change only while the status is still PENDING. */
  finalizeIfPending(
    id: string,
    change: FinalStatusChange,
  ): Promise<Result<FinalizeOutcome, NotFoundError | InfrastructureError>>;
  /** Flags an approved transaction whose stock ran out before it could be fulfilled. */
  markOutOfStock(
    id: string,
    updatedAt: string,
  ): Promise<Result<Transaction, NotFoundError | InfrastructureError>>;
}
