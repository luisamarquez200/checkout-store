import { useAppSelector } from '@/app/hooks';
import { TRANSACTION_TEXT } from '@/features/transaction/constants';
import { FulfillmentStatus } from '@/features/transaction/domain/transaction';
import { selectTransaction } from '@/features/transaction/store/transaction.slice';
import { useTransactionPolling } from './use-transaction-polling';

export function useTransactionResult() {
  const transaction = useAppSelector(selectTransaction);
  const { hasGivenUp, checkAgain } = useTransactionPolling();

  return {
    transaction,
    copy: transaction ? TRANSACTION_TEXT.status[transaction.status] : null,
    isOutOfStock: transaction?.fulfillmentStatus === FulfillmentStatus.OUT_OF_STOCK,
    hasGivenUp,
    checkAgain,
  };
}
