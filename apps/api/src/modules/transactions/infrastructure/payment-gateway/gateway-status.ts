import type { TransactionStatus } from '@/modules/transactions/domain/transaction';

const KNOWN_STATUSES: readonly TransactionStatus[] = [
  'PENDING',
  'APPROVED',
  'DECLINED',
  'VOIDED',
  'ERROR',
];

/** Unknown statuses stay PENDING: polling or the webhook will settle them later. */
export const toTransactionStatus = (value: unknown): TransactionStatus =>
  KNOWN_STATUSES.find((status) => status === value) ?? 'PENDING';

const MAX_STATUS_MESSAGE_LENGTH = 255;

export const toStatusMessage = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() !== ''
    ? value.trim().slice(0, MAX_STATUS_MESSAGE_LENGTH)
    : undefined;
