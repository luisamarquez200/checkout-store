import { z } from 'zod';
import type {
  AcceptanceTokens,
  PaymentSnapshot,
} from '@modules/transactions/domain/payment-gateway.port';
import { TransactionStatus } from '@modules/transactions/domain/transaction.entity';

const MAX_STATUS_MESSAGE_LENGTH = 255;

/** Unknown statuses stay PENDING: polling or the webhook will settle them later. */
export const gatewayStatusSchema = z.enum(TransactionStatus).catch(TransactionStatus.PENDING);

export const statusMessageSchema = z
  .string()
  .nullish()
  .transform((value) => value?.trim().slice(0, MAX_STATUS_MESSAGE_LENGTH) || undefined);

const transactionPayloadSchema = z.object({
  data: z.object({
    id: z.string().min(1),
    status: gatewayStatusSchema,
    status_message: statusMessageSchema,
  }),
});

/** Gateway transaction responses are untrusted: anything unexpected yields null. */
export const toPaymentSnapshot = (body: unknown): PaymentSnapshot | null => {
  const parsed = transactionPayloadSchema.safeParse(body);
  if (!parsed.success) return null;
  const { id, status, status_message: statusMessage } = parsed.data.data;
  return { externalId: id, status, statusMessage };
};

const contractSchema = z.object({ acceptance_token: z.string().min(1), permalink: z.url() });

const merchantPayloadSchema = z.object({
  data: z.object({
    presigned_acceptance: contractSchema,
    presigned_personal_data_auth: contractSchema,
  }),
});

/** Merchant info is untrusted too: only the two presigned contracts are kept. */
export const toAcceptanceTokens = (body: unknown): AcceptanceTokens | null => {
  const parsed = merchantPayloadSchema.safeParse(body);
  if (!parsed.success) return null;
  const { presigned_acceptance: policy, presigned_personal_data_auth: personalData } =
    parsed.data.data;
  return {
    endUserPolicy: { token: policy.acceptance_token, permalink: policy.permalink },
    personalDataAuthorization: {
      token: personalData.acceptance_token,
      permalink: personalData.permalink,
    },
  };
};
