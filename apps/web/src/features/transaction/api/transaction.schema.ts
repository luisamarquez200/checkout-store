import { z } from 'zod';
import { CardBrand } from '@/features/checkout';
import {
  FulfillmentStatus,
  type Transaction,
  TransactionStatus,
} from '@/features/transaction/domain/transaction';

const cents = z.number().int().nonnegative();

export const transactionSchema: z.ZodType<Transaction> = z.object({
  id: z.string().min(1),
  reference: z.string().min(1),
  productId: z.string().min(1),
  quantity: z.number().int().positive(),
  status: z.enum(TransactionStatus),
  statusMessage: z.string().optional(),
  currency: z.string(),
  amounts: z.object({
    productAmountInCents: cents,
    baseFeeInCents: cents,
    deliveryFeeInCents: cents,
    totalInCents: cents,
  }),
  card: z.object({ brand: z.enum(CardBrand), lastFour: z.string().regex(/^\d{4}$/) }),
  fulfillmentStatus: z.enum(FulfillmentStatus).optional(),
});
