import { z } from 'zod';
import type { AcceptanceTokens } from '@/features/checkout/domain/acceptance-tokens';

const contractSchema = z.object({ token: z.string().min(1), permalink: z.url() });

export const acceptanceTokensSchema: z.ZodType<AcceptanceTokens> = z.object({
  endUserPolicy: contractSchema,
  personalDataAuthorization: contractSchema,
});
