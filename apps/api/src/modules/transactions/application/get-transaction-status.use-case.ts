import type { PaymentGatewayPort } from '@modules/transactions/domain/payment-gateway.port';
import { isFinalStatus, type Transaction } from '@modules/transactions/domain/transaction.entity';
import type { TransactionRepositoryPort } from '@modules/transactions/domain/transaction-repository.port';
import { notFound } from '@shared/domain-error';
import { err, ok, type Result } from '@shared/result';
import type {
  FinalizeTransactionError,
  FinalizeTransactionUseCase,
} from './finalize-transaction.use-case';

export class GetTransactionStatusUseCase {
  constructor(
    private readonly transactions: TransactionRepositoryPort,
    private readonly paymentGateway: PaymentGatewayPort,
    private readonly finalizeTransaction: Pick<FinalizeTransactionUseCase, 'execute'>,
  ) {}

  async execute(id: string): Promise<Result<Transaction, FinalizeTransactionError>> {
    const found = await this.transactions.findById(id);
    if (!found.ok) return found;
    if (!found.value) return err(notFound('Transaction', id));

    const transaction = found.value;
    if (!transaction.isPending || !transaction.externalId) return ok(transaction);

    // A gateway hiccup while polling is not fatal: the client keeps polling a PENDING transaction.
    const payment = await this.paymentGateway.getPayment(transaction.externalId);
    if (!payment.ok || !isFinalStatus(payment.value.status)) return ok(transaction);

    return this.finalizeTransaction.execute({
      transactionId: transaction.id,
      status: payment.value.status,
      externalId: payment.value.externalId,
      statusMessage: payment.value.statusMessage,
    });
  }
}
