import {
  isFinalStatus,
  type Transaction,
  type TransactionStatus,
} from '@modules/transactions/domain/transaction.entity';
import type { TransactionRepositoryPort } from '@modules/transactions/domain/transaction-repository.port';
import { invalidState, notFound } from '@shared/domain-error';
import { err, ok, type Result } from '@shared/result';
import type {
  FinalizeTransactionError,
  FinalizeTransactionUseCase,
} from './finalize-transaction.use-case';

/** A payment event whose signature was already verified by the infrastructure layer. */
export interface PaymentEvent {
  reference: string;
  externalId: string;
  status: TransactionStatus;
  amountInCents: number;
  currency: string;
  statusMessage?: string;
}

export class ProcessPaymentEventUseCase {
  constructor(
    private readonly transactions: TransactionRepositoryPort,
    private readonly finalizeTransaction: Pick<FinalizeTransactionUseCase, 'execute'>,
  ) {}

  async execute(event: PaymentEvent): Promise<Result<Transaction, FinalizeTransactionError>> {
    const found = await this.transactions.findByReference(event.reference);
    if (!found.ok) return found;
    if (!found.value) return err(notFound('Transaction', event.reference));

    const transaction = found.value;
    const { total } = transaction.amounts;
    if (event.amountInCents !== total.amountInCents || event.currency !== total.currency) {
      return err(invalidState('Payment event does not match the transaction'));
    }
    if (!isFinalStatus(event.status)) return ok(transaction);

    return this.finalizeTransaction.execute({
      transactionId: transaction.id,
      status: event.status,
      externalId: event.externalId,
      statusMessage: event.statusMessage,
    });
  }
}
