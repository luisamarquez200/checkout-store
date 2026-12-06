import { ResultCard } from '@/features/transaction/components/result-card';
import { useTransactionResult } from '@/features/transaction/hooks/use-transaction-result';

export interface ResultPageProps {
  onFinish: () => void;
}

/** Step 4: final (or still pending) status of the payment. */
export function ResultPage({ onFinish }: ResultPageProps) {
  const { transaction, copy, isOutOfStock, hasGivenUp, checkAgain } = useTransactionResult();
  if (!transaction || !copy) return null;

  return (
    <ResultCard
      copy={copy}
      reference={transaction.reference}
      totalInCents={transaction.amounts.totalInCents}
      currency={transaction.currency}
      cardLastFour={transaction.card.lastFour}
      isOutOfStock={isOutOfStock}
      hasGivenUp={hasGivenUp}
      onCheckAgain={checkAgain}
      onFinish={onFinish}
    />
  );
}
