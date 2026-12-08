import type { InvalidInputError } from '@shared/domain-error';
import { Money } from '@shared/domain/money.value-object';
import type { Quantity } from '@shared/domain/quantity.value-object';
import { ok, type Result } from '@shared/result';

export interface FeesInCents {
  baseFeeInCents: number;
  deliveryFeeInCents: number;
}

export interface TransactionAmountsProps {
  product: Money;
  baseFee: Money;
  deliveryFee: Money;
  total: Money;
}

/** Total = unit price × quantity + base fee + delivery fee; fees are charged once. */
export class TransactionAmounts {
  readonly product: Money;
  readonly baseFee: Money;
  readonly deliveryFee: Money;
  readonly total: Money;

  private constructor(props: TransactionAmountsProps) {
    this.product = props.product;
    this.baseFee = props.baseFee;
    this.deliveryFee = props.deliveryFee;
    this.total = props.total;
    Object.freeze(this);
  }

  static calculate(
    unitPrice: Money,
    quantity: Quantity,
    fees: FeesInCents,
  ): Result<TransactionAmounts, InvalidInputError> {
    const product = unitPrice.multiply(quantity);
    if (!product.ok) return product;
    const baseFee = Money.create(fees.baseFeeInCents, unitPrice.currency);
    if (!baseFee.ok) return baseFee;
    const deliveryFee = Money.create(fees.deliveryFeeInCents, unitPrice.currency);
    if (!deliveryFee.ok) return deliveryFee;

    const subtotal = product.value.add(baseFee.value);
    if (!subtotal.ok) return subtotal;
    const total = subtotal.value.add(deliveryFee.value);
    if (!total.ok) return total;

    return ok(
      new TransactionAmounts({
        product: product.value,
        baseFee: baseFee.value,
        deliveryFee: deliveryFee.value,
        total: total.value,
      }),
    );
  }

  /** Rebuilds persisted amounts; they were validated when the transaction was created. */
  static restore(props: TransactionAmountsProps): TransactionAmounts {
    return new TransactionAmounts(props);
  }
}
