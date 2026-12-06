import { toDeliveryAddressResponse } from '@modules/deliveries/infrastructure/http/delivery-response.mapper';
import type { Transaction } from '@modules/transactions/domain/transaction.entity';
import type { TransactionResponseDto } from './transaction-response.dto';

export const toTransactionResponse = (transaction: Transaction): TransactionResponseDto => ({
  id: transaction.id,
  reference: transaction.reference.value,
  productId: transaction.productId,
  customerId: transaction.customerId,
  quantity: transaction.quantity.value,
  amounts: {
    productAmountInCents: transaction.amounts.product.amountInCents,
    baseFeeInCents: transaction.amounts.baseFee.amountInCents,
    deliveryFeeInCents: transaction.amounts.deliveryFee.amountInCents,
    totalInCents: transaction.amounts.total.amountInCents,
  },
  currency: transaction.amounts.total.currency,
  status: transaction.status,
  card: { brand: transaction.card.brand, lastFour: transaction.card.lastFour },
  deliveryAddress: toDeliveryAddressResponse(transaction.deliveryAddress),
  externalId: transaction.externalId,
  statusMessage: transaction.statusMessage,
  fulfillmentStatus: transaction.fulfillmentStatus,
  deliveryId: transaction.deliveryId,
  createdAt: transaction.createdAt.toISOString(),
  updatedAt: transaction.updatedAt.toISOString(),
});
