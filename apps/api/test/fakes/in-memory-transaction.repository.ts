import type { Transaction } from '@modules/transactions/domain/transaction.entity';
import type {
  ConditionalSave,
  ExpectedState,
  TransactionRepositoryPort,
} from '@modules/transactions/domain/transaction-repository.port';
import {
  type InfrastructureError,
  infrastructureError,
  type NotFoundError,
  notFound,
} from '@shared/domain-error';
import { err, ok, type Result } from '@shared/result';

export const isInState = (transaction: Transaction, expected: ExpectedState): boolean =>
  transaction.status === expected.status &&
  transaction.fulfillmentStatus === expected.fulfillmentStatus;

/** Same conditional-write semantics as the DynamoDB repository. */
export class InMemoryTransactionRepository implements TransactionRepositoryPort {
  private readonly transactions = new Map<string, Transaction>();

  constructor(transactions: Transaction[] = []) {
    transactions.forEach((transaction) => this.transactions.set(transaction.id, transaction));
  }

  create(transaction: Transaction): Promise<Result<Transaction, InfrastructureError>> {
    if (this.transactions.has(transaction.id)) {
      return Promise.resolve(err(infrastructureError('Transaction already exists')));
    }
    this.transactions.set(transaction.id, transaction);
    return Promise.resolve(ok(transaction));
  }

  findById(id: string): Promise<Result<Transaction | null, InfrastructureError>> {
    return Promise.resolve(ok(this.get(id) ?? null));
  }

  findByReference(reference: string): Promise<Result<Transaction | null, InfrastructureError>> {
    const found = this.all().find((t) => t.reference.value === reference);
    return Promise.resolve(ok(found ?? null));
  }

  saveIf(
    transaction: Transaction,
    expected: ExpectedState,
  ): Promise<Result<ConditionalSave, NotFoundError | InfrastructureError>> {
    const current = this.get(transaction.id);
    if (!current) return Promise.resolve(err(notFound('Transaction', transaction.id)));
    if (!isInState(current, expected)) return Promise.resolve(ok({ saved: false, current }));
    this.transactions.set(transaction.id, transaction);
    return Promise.resolve(ok({ saved: true, transaction }));
  }

  get(id: string): Transaction | undefined {
    return this.transactions.get(id);
  }

  all(): Transaction[] {
    return [...this.transactions.values()];
  }
}
