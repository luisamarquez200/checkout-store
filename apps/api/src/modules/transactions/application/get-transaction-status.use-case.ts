import type {
  PaymentGatewayPort,
  PaymentSnapshot,
} from '@modules/transactions/domain/payment-gateway.port';
import { isFinalStatus, type Transaction } from '@modules/transactions/domain/transaction.entity';
import type { TransactionRepositoryPort } from '@modules/transactions/domain/transaction-repository.port';
import { notFound, type PaymentGatewayError } from '@shared/domain-error';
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
    if (!transaction.isPending) return ok(transaction);

    // A gateway hiccup while polling is not fatal: the client keeps polling a PENDING transaction.
    const payment = await this.lookUpPayment(transaction);
    if (!payment.ok || !payment.value || !isFinalStatus(payment.value.status)) {
      return ok(transaction);
    }

    return this.finalizeTransaction.execute({
      transactionId: transaction.id,
      status: payment.value.status,
      externalId: payment.value.externalId,
      statusMessage: payment.value.statusMessage,
    });
  }

  /**
   * By external id when the gateway answered the creation; otherwise (the creation timed out)
   * by our reference, because the payment may still have been created.
   */
  private lookUpPayment(
    transaction: Transaction,
  ): Promise<Result<PaymentSnapshot | null, PaymentGatewayError>> {
    return transaction.externalId
      ? this.paymentGateway.getPayment(transaction.externalId)
      : this.paymentGateway.findPaymentByReference(transaction.reference.value);
  }
}
