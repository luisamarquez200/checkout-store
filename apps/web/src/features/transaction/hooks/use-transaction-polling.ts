import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { LoadStatus } from '@/shared/lib/load-status';
import { isPending } from '@/features/transaction/domain/transaction';
import {
  pollingRestarted,
  refreshTransaction,
  selectPolling,
  selectTransaction,
} from '@/features/transaction/store/transaction.slice';

export const POLL_INTERVAL_MS = 3_000;
/** About one minute; the webhook may still finish it, so the shopper can check again later. */
export const MAX_POLL_ATTEMPTS = 20;

/** Asks the backend for the status while the transaction is PENDING, one request at a time. */
export function useTransactionPolling() {
  const dispatch = useAppDispatch();
  const transaction = useAppSelector(selectTransaction);
  const polling = useAppSelector(selectPolling);

  const pendingId = transaction && isPending(transaction) ? transaction.id : null;
  const hasAttemptsLeft = polling.attempts < MAX_POLL_ATTEMPTS;
  const isWaiting = polling.status !== LoadStatus.LOADING;

  useEffect(() => {
    if (!pendingId || !hasAttemptsLeft || !isWaiting) return;
    const timer = setTimeout(() => {
      void dispatch(refreshTransaction(pendingId));
    }, POLL_INTERVAL_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [dispatch, pendingId, hasAttemptsLeft, isWaiting, polling.attempts]);

  return {
    hasGivenUp: pendingId !== null && !hasAttemptsLeft,
    checkAgain: () => dispatch(pollingRestarted()),
  };
}
