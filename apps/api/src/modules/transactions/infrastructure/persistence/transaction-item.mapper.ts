import { z } from 'zod';
import { DeliveryAddress } from '@modules/deliveries';
import {
  addressItemSchema,
  toAddressItem,
} from '@modules/deliveries/infrastructure/persistence/delivery-item.mapper';
import { CardBrand, CardSummary } from '@modules/transactions/domain/card-summary.value-object';
import { TransactionAmounts } from '@modules/transactions/domain/transaction-amounts.value-object';
import { TransactionReference } from '@modules/transactions/domain/transaction-reference.value-object';
import {
  FulfillmentStatus,
  Transaction,
  TransactionStatus,
} from '@modules/transactions/domain/transaction.entity';
import { Currency, Money } from '@shared/domain/money.value-object';
import { Quantity } from '@shared/domain/quantity.value-object';
import { type ItemMapper, parseItem } from '@shared/infrastructure/dynamodb/item-mapper';
import { combine, map } from '@shared/result';
import { toFieldValidation } from '@shared/validation';

const transactionItemSchema = z.object({
  id: z.string(),
  reference: z.string(),
  productId: z.string(),
  customerId: z.string(),
  quantity: z.number(),
  amounts: z.object({
    productInCents: z.number(),
    baseFeeInCents: z.number(),
    deliveryFeeInCents: z.number(),
    totalInCents: z.number(),
  }),
  currency: z.enum(Currency),
  status: z.enum(TransactionStatus),
  card: z.object({ brand: z.enum(CardBrand), lastFour: z.string() }),
  deliveryAddress: addressItemSchema,
  externalId: z.string().optional(),
  statusMessage: z.string().optional(),
  fulfillmentStatus: z.enum(FulfillmentStatus).optional(),
  deliveryId: z.string().optional(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

type TransactionItem = z.output<typeof transactionItemSchema>;

const toTransaction = (data: TransactionItem) => {
  const money = (cents: number) => toFieldValidation(Money.create(cents, data.currency));
  return map(
    combine([
      toFieldValidation(TransactionReference.create(data.reference)),
      toFieldValidation(Quantity.create(data.quantity)),
      money(data.amounts.productInCents),
      money(data.amounts.baseFeeInCents),
      money(data.amounts.deliveryFeeInCents),
      money(data.amounts.totalInCents),
      toFieldValidation(CardSummary.create(data.card)),
      toFieldValidation(DeliveryAddress.create(data.deliveryAddress)),
    ]),
    ([reference, quantity, product, baseFee, deliveryFee, total, card, deliveryAddress]) =>
      Transaction.restore({
        ...data,
        reference,
        quantity,
        amounts: TransactionAmounts.restore({ product, baseFee, deliveryFee, total }),
        card,
        deliveryAddress,
        createdAt: new Date(data.createdAt),
        updatedAt: new Date(data.updatedAt),
      }),
  );
};

export const transactionItemMapper: ItemMapper<Transaction> = {
  toItem: (transaction) => ({
    id: transaction.id,
    reference: transaction.reference.value,
    productId: transaction.productId,
    customerId: transaction.customerId,
    quantity: transaction.quantity.value,
    amounts: {
      productInCents: transaction.amounts.product.amountInCents,
      baseFeeInCents: transaction.amounts.baseFee.amountInCents,
      deliveryFeeInCents: transaction.amounts.deliveryFee.amountInCents,
      totalInCents: transaction.amounts.total.amountInCents,
    },
    currency: transaction.amounts.total.currency,
    status: transaction.status,
    card: { brand: transaction.card.brand, lastFour: transaction.card.lastFour },
    deliveryAddress: toAddressItem(transaction.deliveryAddress),
    externalId: transaction.externalId,
    statusMessage: transaction.statusMessage,
    fulfillmentStatus: transaction.fulfillmentStatus,
    deliveryId: transaction.deliveryId,
    createdAt: transaction.createdAt.toISOString(),
    updatedAt: transaction.updatedAt.toISOString(),
  }),
  fromItem: (item) => parseItem('transaction', transactionItemSchema, item, toTransaction),
};
