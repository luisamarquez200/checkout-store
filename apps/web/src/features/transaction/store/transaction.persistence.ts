import { z } from 'zod';
import { transactionSchema } from '@/features/transaction/api/transaction.schema';
import type { Transaction } from '@/features/transaction/domain/transaction';
import { initialTransactionState, type TransactionState } from './transaction.slice';

/** The last transaction (reference, status, totals, last four digits) to resume its result. */
export interface PersistedTransaction {
  current: Transaction | null;
}

export const persistedTransactionSchema: z.ZodType<PersistedTransaction> = z.object({
  current: transactionSchema.nullable(),
});

export const toPersistedTransaction = ({ current }: TransactionState): PersistedTransaction => ({
  current,
});

/** Polling starts over: a PENDING transaction keeps being checked after the reload. */
export const restoreTransaction = ({ current }: PersistedTransaction): TransactionState => ({
  ...initialTransactionState,
  current,
});
