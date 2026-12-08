import { Customer, type CustomerRepositoryPort } from '@modules/customers';
import { DeliveryAddress, type DeliveryAddressInput } from '@modules/deliveries';
import type { Product, ProductRepositoryPort } from '@modules/products';
import type { PaymentGatewayPort } from '@modules/transactions/domain/payment-gateway.port';
import {
  PaymentDetails,
  type PaymentDetailsInput,
} from '@modules/transactions/domain/payment-details.value-object';
import type { ReferenceGenerator } from '@modules/transactions/domain/reference-generator.port';
import {
  type FeesInCents,
  TransactionAmounts,
} from '@modules/transactions/domain/transaction-amounts.value-object';
import {
  isFinalStatus,
  Transaction,
  TransactionStatus,
} from '@modules/transactions/domain/transaction.entity';
import {
  latestOf,
  PENDING_STATE,
  type TransactionRepositoryPort,
} from '@modules/transactions/domain/transaction-repository.port';
import {
  type InfrastructureError,
  type InvalidInputError,
  type InvalidStateError,
  type NotFoundError,
  type OutOfStockError,
  type PaymentGatewayError,
  PaymentGatewayErrorKind,
  invalidInput,
  notFound,
  outOfStock,
} from '@shared/domain-error';
import { Quantity } from '@shared/domain/quantity.value-object';
import type { Clock } from '@shared/ports/clock.port';
import type { IdGenerator } from '@shared/ports/id-generator.port';
import { combine, err, ok, type Result } from '@shared/result';
import { toFieldValidation } from '@shared/validation';
import type { FinalizeTransactionUseCase } from './finalize-transaction.use-case';

export interface CreateTransactionCommand {
  productId: string;
  quantity?: number;
  customer: { fullName: string; email: string; phone: string };
  deliveryAddress: DeliveryAddressInput;
  payment: PaymentDetailsInput;
}

export type CreateTransactionError =
  InvalidInputError | NotFoundError | OutOfStockError | InvalidStateError | InfrastructureError;

type CreateResult = Promise<Result<Transaction, CreateTransactionError>>;

export interface CreateTransactionDependencies {
  products: ProductRepositoryPort;
  customers: CustomerRepositoryPort;
  transactions: TransactionRepositoryPort;
  paymentGateway: PaymentGatewayPort;
  finalizeTransaction: Pick<FinalizeTransactionUseCase, 'execute'>;
  ids: IdGenerator;
  references: ReferenceGenerator;
  clock: Clock;
  fees: FeesInCents;
}

interface ValidatedCommand {
  quantity: Quantity;
  customer: Customer;
  deliveryAddress: DeliveryAddress;
  payment: PaymentDetails;
}

const DEFAULT_QUANTITY = 1;

export class CreateTransactionUseCase {
  constructor(private readonly deps: CreateTransactionDependencies) {}

  async execute(command: CreateTransactionCommand): CreateResult {
    const input = this.validate(command);
    if (!input.ok) return input;
    const { quantity, customer, deliveryAddress, payment } = input.value;

    const product = await this.findProductWithStock(command.productId, quantity);
    if (!product.ok) return product;

    const amounts = TransactionAmounts.calculate(product.value.price, quantity, this.deps.fees);
    if (!amounts.ok) return amounts;

    const buyer = await this.findOrCreateCustomer(customer);
    if (!buyer.ok) return buyer;

    const reference = this.deps.references.generate();
    if (!reference.ok) return reference;

    const transaction = Transaction.create(
      {
        id: this.deps.ids.generate(),
        reference: reference.value,
        productId: product.value.id,
        customerId: buyer.value.id,
        quantity,
        amounts: amounts.value,
        card: payment.card,
        deliveryAddress,
      },
      this.deps.clock.now(),
    );
    const created = await this.deps.transactions.create(transaction);
    if (!created.ok) return created;

    return this.charge(created.value, buyer.value, payment);
  }

  private validate(command: CreateTransactionCommand): Result<ValidatedCommand, InvalidInputError> {
    const validated = combine([
      toFieldValidation(Quantity.create(command.quantity ?? DEFAULT_QUANTITY)),
      toFieldValidation(
        Customer.create({
          id: this.deps.ids.generate(),
          ...command.customer,
          createdAt: this.deps.clock.now(),
        }),
      ),
      toFieldValidation(DeliveryAddress.create(command.deliveryAddress)),
      toFieldValidation(PaymentDetails.create(command.payment)),
    ]);
    if (!validated.ok) return err(invalidInput(validated.error));

    const [quantity, customer, deliveryAddress, payment] = validated.value;
    return ok({ quantity, customer, deliveryAddress, payment });
  }

  private async findProductWithStock(
    productId: string,
    quantity: Quantity,
  ): Promise<Result<Product, NotFoundError | OutOfStockError | InfrastructureError>> {
    const found = await this.deps.products.findById(productId);
    if (!found.ok) return found;
    if (!found.value) return err(notFound('Product', productId));
    if (!found.value.hasStockFor(quantity)) return err(outOfStock(productId));
    return ok(found.value);
  }

  /** A returning customer (same email) keeps their record; a new one is stored. */
  private async findOrCreateCustomer(
    candidate: Customer,
  ): Promise<Result<Customer, InfrastructureError>> {
    const existing = await this.deps.customers.findByEmail(candidate.email);
    if (!existing.ok) return existing;
    if (existing.value) return ok(existing.value);
    return this.deps.customers.save(candidate);
  }

  private async charge(
    transaction: Transaction,
    customer: Customer,
    payment: PaymentDetails,
  ): CreateResult {
    const charged = await this.deps.paymentGateway.createPayment({
      reference: transaction.reference.value,
      amount: transaction.amounts.total,
      customerEmail: customer.email.value,
      cardToken: payment.cardToken,
      installments: payment.installments,
      acceptanceToken: payment.acceptanceToken,
      personalDataAuthToken: payment.personalDataAuthToken,
    });
    if (!charged.ok) return this.handleGatewayFailure(transaction, charged.error);

    const { externalId, status, statusMessage } = charged.value;
    if (isFinalStatus(status)) {
      return this.deps.finalizeTransaction.execute({
        transactionId: transaction.id,
        status,
        externalId,
        statusMessage,
      });
    }
    return this.attachExternalId(transaction, externalId);
  }

  /**
   * An unavailable gateway may still have created the payment: stay PENDING and let the webhook
   * settle it. A rejected request never created one, so it ends in ERROR.
   */
  private async handleGatewayFailure(
    transaction: Transaction,
    error: PaymentGatewayError,
  ): CreateResult {
    if (error.kind === PaymentGatewayErrorKind.UNAVAILABLE) return ok(transaction);
    return this.deps.finalizeTransaction.execute({
      transactionId: transaction.id,
      status: TransactionStatus.ERROR,
      statusMessage: error.message,
    });
  }

  private async attachExternalId(transaction: Transaction, externalId: string): CreateResult {
    const updated = transaction.attachExternalId(externalId, this.deps.clock.now());
    if (!updated.ok) return updated;

    const saved = await this.deps.transactions.saveIf(updated.value, PENDING_STATE);
    if (!saved.ok) return saved;
    return ok(latestOf(saved.value));
  }
}
