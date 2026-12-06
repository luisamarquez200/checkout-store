import type { InfrastructureError, OutOfStockError } from '../../../shared/domain-error';
import type { Result } from '../../../shared/result';
import type { Delivery } from '../../deliveries/domain/delivery';
import type { Transaction } from './transaction';

export interface Fulfillment {
  /** The approved transaction, already marked as FULFILLED with its delivery id. */
  transaction: Transaction;
  delivery: Delivery;
}

export interface OrderFulfillmentPort {
  /**
   * All or nothing: decrements stock only if `stock >= quantity`, stores the delivery and marks
   * the transaction as fulfilled. Returns OUT_OF_STOCK, writing nothing, when stock is short.
   */
  fulfill(
    fulfillment: Fulfillment,
  ): Promise<Result<Transaction, OutOfStockError | InfrastructureError>>;
}
