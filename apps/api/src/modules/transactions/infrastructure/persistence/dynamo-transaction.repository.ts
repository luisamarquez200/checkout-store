import type { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import type { Transaction } from '@modules/transactions/domain/transaction.entity';
import type {
  ConditionalSave,
  ExpectedState,
  TransactionRepositoryPort,
} from '@modules/transactions/domain/transaction-repository.port';
import {
  type InfrastructureError,
  type NotFoundError,
  infrastructureError,
  notFound,
} from '@shared/domain-error';
import { DynamoRepository } from '@shared/infrastructure/dynamodb/dynamo.repository';
import { TRANSACTIONS_BY_REFERENCE_INDEX } from '@shared/infrastructure/dynamodb/tables';
import { err, ok, type Result } from '@shared/result';
import { expectedStateCondition } from './expected-state.condition';
import { transactionItemMapper } from './transaction-item.mapper';

const NEW_ITEM_CONDITION = { expression: 'attribute_not_exists(id)' };

export class DynamoTransactionRepository
  extends DynamoRepository<Transaction>
  implements TransactionRepositoryPort
{
  constructor(client: DynamoDBDocumentClient, tableName: string) {
    super(client, tableName, transactionItemMapper);
  }

  async create(transaction: Transaction): Promise<Result<Transaction, InfrastructureError>> {
    const written = await this.put(transaction, NEW_ITEM_CONDITION);
    if (!written.ok) return written;
    return written.value.written
      ? ok(transaction)
      : err(infrastructureError(`Transaction ${transaction.id} already exists`));
  }

  findById(id: string): Promise<Result<Transaction | null, InfrastructureError>> {
    return this.getById(id, { consistentRead: true });
  }

  findByReference(reference: string): Promise<Result<Transaction | null, InfrastructureError>> {
    return this.queryFirst(TRANSACTIONS_BY_REFERENCE_INDEX, 'reference', reference);
  }

  async saveIf(
    transaction: Transaction,
    expected: ExpectedState,
  ): Promise<Result<ConditionalSave, NotFoundError | InfrastructureError>> {
    const written = await this.put(transaction, expectedStateCondition(expected));
    if (!written.ok) return written;
    if (written.value.written) return ok({ saved: true, transaction });

    const current = await this.findById(transaction.id);
    if (!current.ok) return current;
    if (!current.value) return err(notFound('Transaction', transaction.id));
    return ok({ saved: false, current: current.value });
  }
}
