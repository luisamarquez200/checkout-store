import type {
  Fulfillment,
  OrderFulfillmentPort,
} from '@modules/transactions/domain/order-fulfillment.port';
import type { Transaction } from '@modules/transactions/domain/transaction.entity';
import { AWAITING_FULFILLMENT_STATE } from '@modules/transactions/domain/transaction-repository.port';
import {
  type InfrastructureError,
  infrastructureError,
  type OutOfStockError,
  outOfStock,
} from '@shared/domain-error';
import { err, ok, type Result } from '@shared/result';
import type { InMemoryDeliveryRepository } from './in-memory-delivery.repository';
import type { InMemoryProductRepository } from './in-memory-product.repository';
import { type InMemoryTransactionRepository, isInState } from './in-memory-transaction.repository';

/** All-or-nothing like the DynamoDB transaction: nothing changes unless every check passes. */
export class InMemoryOrderFulfillment implements OrderFulfillmentPort {
  constructor(
    private readonly products: InMemoryProductRepository,
    private readonly transactions: InMemoryTransactionRepository,
    private readonly deliveries: InMemoryDeliveryRepository,
  ) {}

  async fulfill({
    transaction,
    delivery,
  }: Fulfillment): Promise<Result<Transaction, OutOfStockError | InfrastructureError>> {
    const current = this.transactions.get(transaction.id);
    if (!current || !isInState(current, AWAITING_FULFILLMENT_STATE)) {
      return err(infrastructureError('Transaction is not awaiting fulfillment'));
    }
    if (!this.products.decrementStock(transaction.productId, transaction.quantity.value)) {
      return err(outOfStock(transaction.productId));
    }
    this.deliveries.add(delivery);
    await this.transactions.saveIf(transaction, AWAITING_FULFILLMENT_STATE);
    return ok(transaction);
  }
}
