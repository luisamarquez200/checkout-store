import type { InfrastructureError, OutOfStockError } from '@shared/domain-error';
import type { Result } from '@shared/result';
import type { Delivery } from '@modules/deliveries';
import type { Transaction } from './transaction.entity';

export interface Fulfillment {
  /** The approved transaction, already marked as FULFILLED with its delivery id. */
  transaction: Transaction;
  delivery: Delivery;
}

export interface OrderFulfillmentPort {
  /**
   * All or nothing: decrements stock only if `stock >= quantity`, stores the delivery and saves
   * the fulfilled transaction. Returns OUT_OF_STOCK, writing nothing, when stock is short.
   */
  fulfill(
    fulfillment: Fulfillment,
  ): Promise<Result<Transaction, OutOfStockError | InfrastructureError>>;
}
