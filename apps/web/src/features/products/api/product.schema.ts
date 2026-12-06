import { z } from 'zod';
import type { Product } from '@/features/products/domain/product';

export const productSchema: z.ZodType<Product> = z.object({
  id: z.string().min(1),
  name: z.string(),
  description: z.string(),
  priceInCents: z.number().int().nonnegative(),
  currency: z.string(),
  stock: z.number().int().nonnegative(),
  imageUrl: z.string(),
});
