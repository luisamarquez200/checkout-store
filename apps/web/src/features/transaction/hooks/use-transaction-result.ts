import { useAppSelector } from '@/app/hooks';
import { formatDeliveryAddress, selectDelivery } from '@/features/checkout';
import { selectProductById } from '@/features/products';
import { TRANSACTION_TEXT } from '@/features/transaction/constants';
import { FulfillmentStatus } from '@/features/transaction/domain/transaction';
import { selectTransaction } from '@/features/transaction/store/transaction.slice';
import { useTransactionPolling } from './use-transaction-polling';

export function useTransactionResult() {
  const transaction = useAppSelector(selectTransaction);
  const product = useAppSelector((state) =>
    transaction ? selectProductById(state, transaction.productId) : undefined,
  );
  const delivery = useAppSelector(selectDelivery);
  const { hasGivenUp, checkAgain } = useTransactionPolling();

  return {
    transaction,
    copy: transaction ? TRANSACTION_TEXT.status[transaction.status] : null,
    item: product ? { name: product.name, imageUrl: product.imageUrl } : undefined,
    deliveryAddress: delivery ? formatDeliveryAddress(delivery) : undefined,
    isOutOfStock: transaction?.fulfillmentStatus === FulfillmentStatus.OUT_OF_STOCK,
    hasGivenUp,
    checkAgain,
  };
}
