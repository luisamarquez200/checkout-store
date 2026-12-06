import type { InfrastructureError, NotFoundError } from '@/shared/domain-error';
import type { Clock } from '@/shared/ports/clock.port';
import type { IdGenerator } from '@/shared/ports/id-generator.port';
import { err, ok, type Result } from '@/shared/result';
import { createDelivery } from '@/modules/deliveries/domain/delivery';
import type { OrderFulfillmentPort } from '@/modules/transactions/domain/order-fulfillment.port';
import {
  type FinalTransactionStatus,
  markFulfilled,
  type Transaction,
} from '@/modules/transactions/domain/transaction';
import type { TransactionRepositoryPort } from '@/modules/transactions/domain/transaction-repository.port';

export interface FinalizeTransactionCommand {
  transactionId: string;
  status: FinalTransactionStatus;
  externalId?: string;
  statusMessage?: string;
}

export type FinalizeTransactionError = NotFoundError | InfrastructureError;

/**
 * Moves a PENDING transaction to its final status exactly once. Only the caller that wins the
 * conditional transition fulfills an approval (stock decrement + delivery, atomically), so
 * polling and the webhook can both run without double-decrementing stock.
 */
export class FinalizeTransactionUseCase {
  constructor(
    private readonly transactions: TransactionRepositoryPort,
    private readonly fulfillment: OrderFulfillmentPort,
    private readonly ids: IdGenerator,
    private readonly clock: Clock,
  ) {}

  async execute(
    command: FinalizeTransactionCommand,
  ): Promise<Result<Transaction, FinalizeTransactionError>> {
    const outcome = await this.transactions.finalizeIfPending(command.transactionId, {
      status: command.status,
      externalId: command.externalId,
      statusMessage: command.statusMessage,
      updatedAt: this.clock.now().toISOString(),
    });
    if (!outcome.ok) return outcome;

    const { transitioned, transaction } = outcome.value;
    if (!transitioned || transaction.status !== 'APPROVED') return ok(transaction);
    return this.fulfill(transaction);
  }

  private async fulfill(
    transaction: Transaction,
  ): Promise<Result<Transaction, FinalizeTransactionError>> {
    const now = this.clock.now();
    const delivery = createDelivery(
      {
        transactionId: transaction.id,
        customerId: transaction.customerId,
        productId: transaction.productId,
        quantity: transaction.quantity,
        address: transaction.deliveryAddress,
      },
      this.ids.generate(),
      now,
    );

    const fulfilled = await this.fulfillment.fulfill({
      transaction: markFulfilled(transaction, delivery.id, now),
      delivery,
    });
    if (fulfilled.ok) return fulfilled;
    if (fulfilled.error.type === 'OUT_OF_STOCK') {
      return this.transactions.markOutOfStock(transaction.id, now.toISOString());
    }
    return err(fulfilled.error);
  }
}
