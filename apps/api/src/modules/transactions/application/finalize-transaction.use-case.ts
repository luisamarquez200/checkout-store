import { Delivery } from '@modules/deliveries';
import type { OrderFulfillmentPort } from '@modules/transactions/domain/order-fulfillment.port';
import type {
  FinalStatusChange,
  Transaction,
} from '@modules/transactions/domain/transaction.entity';
import {
  AWAITING_FULFILLMENT_STATE,
  latestOf,
  PENDING_STATE,
  type TransactionRepositoryPort,
} from '@modules/transactions/domain/transaction-repository.port';
import {
  ErrorCode,
  type InfrastructureError,
  type InvalidStateError,
  type NotFoundError,
  notFound,
} from '@shared/domain-error';
import type { Clock } from '@shared/ports/clock.port';
import type { IdGenerator } from '@shared/ports/id-generator.port';
import { err, ok, type Result } from '@shared/result';

export interface FinalizeTransactionCommand extends FinalStatusChange {
  transactionId: string;
}

export type FinalizeTransactionError = NotFoundError | InvalidStateError | InfrastructureError;

type FinalizeResult = Promise<Result<Transaction, FinalizeTransactionError>>;

/**
 * Moves a PENDING transaction to its final status exactly once. Only the caller whose conditional
 * save wins fulfills an approval (stock + delivery, atomically), so polling and the webhook can
 * both run without decrementing stock twice.
 */
export class FinalizeTransactionUseCase {
  constructor(
    private readonly transactions: TransactionRepositoryPort,
    private readonly fulfillment: OrderFulfillmentPort,
    private readonly ids: IdGenerator,
    private readonly clock: Clock,
  ) {}

  async execute(command: FinalizeTransactionCommand): FinalizeResult {
    const found = await this.transactions.findById(command.transactionId);
    if (!found.ok) return found;
    if (!found.value) return err(notFound('Transaction', command.transactionId));

    const finalized = found.value.finalize(command, this.clock.now());
    if (!finalized.ok) return ok(found.value);

    const saved = await this.transactions.saveIf(finalized.value, PENDING_STATE);
    if (!saved.ok) return saved;
    if (!saved.value.saved) return ok(saved.value.current);

    const transaction = saved.value.transaction;
    return transaction.isAwaitingFulfillment ? this.fulfill(transaction) : ok(transaction);
  }

  private async fulfill(transaction: Transaction): FinalizeResult {
    const now = this.clock.now();
    const delivery = Delivery.create({
      id: this.ids.generate(),
      transactionId: transaction.id,
      customerId: transaction.customerId,
      productId: transaction.productId,
      quantity: transaction.quantity,
      address: transaction.deliveryAddress,
      createdAt: now,
    });
    const fulfilled = transaction.markFulfilled(delivery.id, now);
    if (!fulfilled.ok) return fulfilled;

    const result = await this.fulfillment.fulfill({ transaction: fulfilled.value, delivery });
    if (result.ok) return result;
    if (result.error.type !== ErrorCode.OUT_OF_STOCK) return err(result.error);
    return this.flagOutOfStock(transaction, now);
  }

  private async flagOutOfStock(transaction: Transaction, now: Date): FinalizeResult {
    const flagged = transaction.markOutOfStock(now);
    if (!flagged.ok) return flagged;

    const saved = await this.transactions.saveIf(flagged.value, AWAITING_FULFILLMENT_STATE);
    if (!saved.ok) return saved;
    return ok(latestOf(saved.value));
  }
}
