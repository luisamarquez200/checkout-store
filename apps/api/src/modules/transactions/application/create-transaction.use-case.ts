import {
  type InfrastructureError,
  type InvalidInputError,
  type NotFoundError,
  type OutOfStockError,
  invalidInput,
  notFound,
  outOfStock,
} from '@/shared/domain-error';
import type { Clock } from '@/shared/ports/clock.port';
import type { IdGenerator } from '@/shared/ports/id-generator.port';
import { combine, err, ok, type Result } from '@/shared/result';
import { toFieldValidation, validateIntegerInRange } from '@/shared/validation';
import {
  type Customer,
  type CustomerData,
  createCustomer,
  validateCustomerData,
} from '@/modules/customers/domain/customer';
import type { CustomerRepositoryPort } from '@/modules/customers/domain/customer-repository.port';
import {
  type DeliveryAddress,
  validateDeliveryAddress,
} from '@/modules/deliveries/domain/delivery';
import { hasStockFor, type Product } from '@/modules/products/domain/product';
import type { ProductRepositoryPort } from '@/modules/products/domain/product-repository.port';
import { calculateAmounts, type Fees } from '@/modules/transactions/domain/amounts';
import type { PaymentGatewayPort } from '@/modules/transactions/domain/payment-gateway.port';
import {
  type PaymentDetails,
  validatePaymentDetails,
} from '@/modules/transactions/domain/payment-details';
import type { ReferenceGenerator } from '@/modules/transactions/domain/reference-generator.port';
import {
  createPendingTransaction,
  isFinalStatus,
  type Transaction,
} from '@/modules/transactions/domain/transaction';
import type { TransactionRepositoryPort } from '@/modules/transactions/domain/transaction-repository.port';
import type { FinalizeTransactionUseCase } from './finalize-transaction.use-case';

export interface CreateTransactionCommand {
  productId: string;
  quantity?: number;
  customer: CustomerData;
  deliveryAddress: DeliveryAddress;
  payment: PaymentDetails;
}

export type CreateTransactionError =
  InvalidInputError | NotFoundError | OutOfStockError | InfrastructureError;

export interface CreateTransactionDependencies {
  products: ProductRepositoryPort;
  customers: CustomerRepositoryPort;
  transactions: TransactionRepositoryPort;
  paymentGateway: PaymentGatewayPort;
  finalizeTransaction: Pick<FinalizeTransactionUseCase, 'execute'>;
  ids: IdGenerator;
  references: ReferenceGenerator;
  clock: Clock;
  fees: Fees;
}

interface ValidatedCommand {
  quantity: number;
  customer: CustomerData;
  deliveryAddress: DeliveryAddress;
  payment: PaymentDetails;
}

const MAX_QUANTITY = 100;

export class CreateTransactionUseCase {
  constructor(private readonly deps: CreateTransactionDependencies) {}

  async execute(
    command: CreateTransactionCommand,
  ): Promise<Result<Transaction, CreateTransactionError>> {
    const input = this.validate(command);
    if (!input.ok) return input;
    const { quantity, customer, deliveryAddress, payment } = input.value;

    const product = await this.findProductWithStock(command.productId, quantity);
    if (!product.ok) return product;

    const amounts = calculateAmounts(product.value.priceInCents, quantity, this.deps.fees);
    if (!amounts.ok) return amounts;

    const buyer = await this.findOrCreateCustomer(customer);
    if (!buyer.ok) return buyer;

    const transaction = createPendingTransaction(
      {
        productId: product.value.id,
        customerId: buyer.value.id,
        quantity,
        amounts: amounts.value,
        card: payment.card,
        deliveryAddress,
      },
      { id: this.deps.ids.generate(), reference: this.deps.references.generate() },
      this.deps.clock.now(),
    );
    const saved = await this.deps.transactions.create(transaction);
    if (!saved.ok) return saved;

    return this.charge(saved.value, buyer.value.email, payment);
  }

  private validate(command: CreateTransactionCommand): Result<ValidatedCommand, InvalidInputError> {
    const validated = combine([
      validateIntegerInRange('quantity', command.quantity ?? 1, { min: 1, max: MAX_QUANTITY }),
      toFieldValidation(validateCustomerData(command.customer)),
      toFieldValidation(validateDeliveryAddress(command.deliveryAddress)),
      toFieldValidation(validatePaymentDetails(command.payment)),
    ]);
    if (!validated.ok) return err(invalidInput(validated.error));

    const [quantity, customer, deliveryAddress, payment] = validated.value;
    return ok({ quantity, customer, deliveryAddress, payment });
  }

  private async findProductWithStock(
    productId: string,
    quantity: number,
  ): Promise<Result<Product, NotFoundError | OutOfStockError | InfrastructureError>> {
    const found = await this.deps.products.findById(productId);
    if (!found.ok) return found;
    if (!found.value) return err(notFound('Product', productId));
    if (!hasStockFor(found.value, quantity)) return err(outOfStock(productId));
    return ok(found.value);
  }

  private async findOrCreateCustomer(
    data: CustomerData,
  ): Promise<Result<Customer, InfrastructureError>> {
    const existing = await this.deps.customers.findByEmail(data.email);
    if (!existing.ok) return existing;
    if (existing.value) return ok(existing.value);
    return this.deps.customers.save(
      createCustomer(data, this.deps.ids.generate(), this.deps.clock.now()),
    );
  }

  private async charge(
    transaction: Transaction,
    customerEmail: string,
    payment: PaymentDetails,
  ): Promise<Result<Transaction, NotFoundError | InfrastructureError>> {
    const charged = await this.deps.paymentGateway.createPayment({
      reference: transaction.reference,
      amountInCents: transaction.amounts.totalInCents,
      currency: transaction.currency,
      customerEmail,
      cardToken: payment.cardToken,
      installments: payment.installments,
      acceptanceToken: payment.acceptanceToken,
      personalDataAuthToken: payment.personalDataAuthToken,
    });

    if (!charged.ok) {
      // An unavailable gateway may still have created the payment: stay PENDING and let the
      // webhook settle it. A rejected request never created one, so it ends in ERROR.
      if (charged.error.kind === 'UNAVAILABLE') return ok(transaction);
      return this.deps.finalizeTransaction.execute({
        transactionId: transaction.id,
        status: 'ERROR',
        statusMessage: charged.error.message,
      });
    }

    const { externalId, status, statusMessage } = charged.value;
    if (isFinalStatus(status)) {
      return this.deps.finalizeTransaction.execute({
        transactionId: transaction.id,
        status,
        externalId,
        statusMessage,
      });
    }
    // Conditional: never overwrites a transaction the webhook may have finalized meanwhile.
    return this.deps.transactions.attachExternalId(
      transaction.id,
      externalId,
      this.deps.clock.now().toISOString(),
    );
  }
}
