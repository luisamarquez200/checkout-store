import {
  PaymentDetails,
  type PaymentDetailsInput,
} from '@modules/transactions/domain/payment-details.value-object';
import {
  type FeesInCents,
  TransactionAmounts,
} from '@modules/transactions/domain/transaction-amounts.value-object';
import { TransactionReference } from '@modules/transactions/domain/transaction-reference.value-object';
import {
  FulfillmentStatus,
  Transaction,
  type TransactionProps,
  TransactionStatus,
} from '@modules/transactions/domain/transaction.entity';
import { Money } from '@shared/domain/money.value-object';
import { Quantity } from '@shared/domain/quantity.value-object';
import { CUSTOMER_ID } from '@test/builders/customer.builder';
import { anAddress, TRANSACTION_ID } from '@test/builders/delivery.builder';
import { PRODUCT_ID } from '@test/builders/product.builder';
import { NOW } from '@test/support/time';
import { unwrap } from '@test/support/unwrap';

export const FEES: FeesInCents = { baseFeeInCents: 500_000, deliveryFeeInCents: 800_000 };
export const REFERENCE = 'CS-REF-1';
export const EXTERNAL_ID = '15113-1764900000-12345';

export const aPaymentInput = (
  overrides: Partial<PaymentDetailsInput> = {},
): PaymentDetailsInput => ({
  cardToken: 'tok_test_123',
  acceptanceToken: 'acceptance-token',
  personalDataAuthToken: 'personal-data-token',
  installments: 1,
  card: { brand: 'VISA', lastFour: '4242' },
  ...overrides,
});

export const aPayment = (overrides: Partial<PaymentDetailsInput> = {}): PaymentDetails =>
  unwrap(PaymentDetails.create(aPaymentInput(overrides)));

export const amountsFor = (unitPriceInCents: number, quantity = 1): TransactionAmounts =>
  unwrap(
    TransactionAmounts.calculate(
      unwrap(Money.create(unitPriceInCents)),
      unwrap(Quantity.create(quantity)),
      FEES,
    ),
  );

class TransactionBuilder {
  private props: TransactionProps = {
    id: TRANSACTION_ID,
    reference: unwrap(TransactionReference.create(REFERENCE)),
    productId: PRODUCT_ID,
    customerId: CUSTOMER_ID,
    quantity: unwrap(Quantity.create(1)),
    amounts: amountsFor(25_000_000),
    status: TransactionStatus.PENDING,
    card: aPayment().card,
    deliveryAddress: anAddress(),
    createdAt: NOW,
    updatedAt: NOW,
  };

  withId(id: string): this {
    return this.with({ id });
  }

  withReference(reference: string): this {
    return this.with({ reference: unwrap(TransactionReference.create(reference)) });
  }

  withQuantity(quantity: number): this {
    return this.with({ quantity: unwrap(Quantity.create(quantity)) });
  }

  withExternalId(externalId: string = EXTERNAL_ID): this {
    return this.with({ externalId });
  }

  withStatus(status: TransactionStatus): this {
    return this.with({ status });
  }

  approved(): this {
    return this.with({ status: TransactionStatus.APPROVED, externalId: EXTERNAL_ID });
  }

  fulfilled(deliveryId: string): this {
    return this.approved().with({ fulfillmentStatus: FulfillmentStatus.FULFILLED, deliveryId });
  }

  build(): Transaction {
    return Transaction.restore(this.props);
  }

  private with(changes: Partial<TransactionProps>): this {
    this.props = { ...this.props, ...changes };
    return this;
  }
}

export const aTransaction = (): TransactionBuilder => new TransactionBuilder();
