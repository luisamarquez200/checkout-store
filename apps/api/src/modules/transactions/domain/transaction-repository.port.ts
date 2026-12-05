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

export interface TransactionRepositoryPort {
  save(transaction: Transaction): Promise<Result<Transaction, InfrastructureError>>;
  findById(id: string): Promise<Result<Transaction | null, InfrastructureError>>;
  findByReference(reference: string): Promise<Result<Transaction | null, InfrastructureError>>;
  /** Conditional write: applies the change only while the status is still PENDING. */
  finalizeIfPending(
    id: string,
    change: FinalStatusChange,
  ): Promise<Result<FinalizeOutcome, NotFoundError | InfrastructureError>>;
}
