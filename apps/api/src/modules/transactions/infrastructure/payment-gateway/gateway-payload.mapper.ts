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

const gatewayTransactionSchema = z.object({
  id: z.string().min(1),
  status: gatewayStatusSchema,
  status_message: statusMessageSchema,
});
type GatewayTransaction = z.infer<typeof gatewayTransactionSchema>;

const transactionPayloadSchema = z.object({ data: gatewayTransactionSchema });
const transactionSearchSchema = z.object({ data: z.array(gatewayTransactionSchema) });

const toSnapshot = ({ id, status, status_message }: GatewayTransaction): PaymentSnapshot => ({
  externalId: id,
  status,
  statusMessage: status_message,
});

/** Gateway transaction responses are untrusted: anything unexpected yields null. */
export const toPaymentSnapshot = (body: unknown): PaymentSnapshot | null => {
  const parsed = transactionPayloadSchema.safeParse(body);
  return parsed.success ? toSnapshot(parsed.data.data) : null;
};

/** Search by reference: `{ payment: null }` when nothing matched, null for an unexpected body. */
export const toPaymentSearchResult = (
  body: unknown,
): { payment: PaymentSnapshot | null } | null => {
  const parsed = transactionSearchSchema.safeParse(body);
  if (!parsed.success) return null;
  const [first] = parsed.data.data;
  return { payment: first ? toSnapshot(first) : null };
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
