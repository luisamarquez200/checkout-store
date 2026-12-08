import { aTransaction } from '@test/builders/transaction.builder';
import { LoadStatus } from '@/shared/lib/load-status';
import {
  persistedTransactionSchema,
  restoreTransaction,
  toPersistedTransaction,
} from './transaction.persistence';
import { initialTransactionState } from './transaction.slice';

describe('transaction persistence', () => {
  it('keeps only the current transaction', () => {
    const state = {
      ...initialTransactionState,
      current: aTransaction().build(),
      polling: { status: LoadStatus.LOADING, attempts: 7 },
    };

    expect(toPersistedTransaction(state)).toEqual({ current: aTransaction().build() });
  });

  it('restores it with a fresh polling budget', () => {
    const restored = restoreTransaction({ current: aTransaction().build() });

    expect(restored.current).toEqual(aTransaction().build());
    expect(restored.polling.attempts).toBe(0);
  });

  it('rejects a stored transaction with an unknown status', () => {
    const current = { ...aTransaction().build(), status: 'MAYBE' };

    expect(persistedTransactionSchema.safeParse({ current }).success).toBe(false);
  });
});
