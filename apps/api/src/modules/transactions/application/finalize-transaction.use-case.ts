import type { InfrastructureError, NotFoundError } from '../../../shared/domain-error';
import type { Clock } from '../../../shared/ports/clock.port';
import type { IdGenerator } from '../../../shared/ports/id-generator.port';
import { err, ok, type Result } from '../../../shared/result';
import { createDelivery } from '../../deliveries/domain/delivery';
import type { DeliveryRepositoryPort } from '../../deliveries/domain/delivery-repository.port';
import type { ProductRepositoryPort } from '../../products/domain/product-repository.port';
import {
  type FinalTransactionStatus,
  markFulfilled,
  markOutOfStock,
  type Transaction,
} from '../domain/transaction';
import type { TransactionRepositoryPort } from '../domain/transaction-repository.port';

export interface FinalizeTransactionCommand {
  transactionId: string;
  status: FinalTransactionStatus;
  externalId?: string;
  statusMessage?: string;
}

export type FinalizeTransactionError = NotFoundError | InfrastructureError;

/**
 * Moves a PENDING transaction to its final status exactly once. Only the caller that wins the
 * conditional transition fulfills an approval (stock decrement + delivery), so polling and the
 * webhook can both run without double-decrementing stock.
 */
export class FinalizeTransactionUseCase {
  constructor(
    private readonly transactions: TransactionRepositoryPort,
    private readonly products: ProductRepositoryPort,
    private readonly deliveries: DeliveryRepositoryPort,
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
  ): Promise<Result<Transaction, InfrastructureError>> {
    const stock = await this.products.decrementStock(transaction.productId, transaction.quantity);
    if (!stock.ok) {
      if (stock.error.type === 'OUT_OF_STOCK') {
        return this.transactions.save(markOutOfStock(transaction, this.clock.now()));
      }
      return err(stock.error);
    }

    const delivery = createDelivery(
      {
        transactionId: transaction.id,
        customerId: transaction.customerId,
        productId: transaction.productId,
        quantity: transaction.quantity,
        address: transaction.deliveryAddress,
      },
      this.ids.generate(),
      this.clock.now(),
    );
    const savedDelivery = await this.deliveries.save(delivery);
    if (!savedDelivery.ok) return savedDelivery;

    return this.transactions.save(markFulfilled(transaction, delivery.id, this.clock.now()));
  }
}
