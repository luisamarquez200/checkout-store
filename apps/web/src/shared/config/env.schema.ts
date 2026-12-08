import { z } from 'zod';

export interface AppEnv {
  apiUrl: string;
  paymentGatewayBaseUrl: string;
  paymentPublicKey: string;
  /** Shown in the summary only; the backend computes the amount actually charged. */
  fees: { baseFeeInCents: number; deliveryFeeInCents: number };
}

/** Same defaults as the API (5.000 and 8.000 COP). */
export const DEFAULT_BASE_FEE_IN_CENTS = 500_000;
export const DEFAULT_DELIVERY_FEE_IN_CENTS = 800_000;

const centsWithDefault = (fallback: number) =>
  z
    .string()
    .regex(/^\d*$/)
    .optional()
    .transform((value) => (value ? Number(value) : fallback));

const envSchema = z.object({
  /** Absolute in local dev; `/api/v1` in AWS, where CloudFront serves web and API together. */
  VITE_API_URL: z.union([z.url(), z.string().regex(/^\/[\w/-]*$/)]),
  VITE_PAYMENT_GATEWAY_BASE_URL: z.url(),
  VITE_PAYMENT_PUBLIC_KEY: z.string().regex(/^pub_/, 'must be a public key'),
  VITE_BASE_FEE_IN_CENTS: centsWithDefault(DEFAULT_BASE_FEE_IN_CENTS),
  VITE_DELIVERY_FEE_IN_CENTS: centsWithDefault(DEFAULT_DELIVERY_FEE_IN_CENTS),
});

const withoutTrailingSlash = (url: string) => url.replace(/\/$/, '');

/** Fails fast with every invalid variable: the app cannot work with a partial configuration. */
export const parseEnv = (raw: unknown): AppEnv => {
  const parsed = envSchema.safeParse(raw);
  if (!parsed.success) {
    const fields = parsed.error.issues.map((issue) => issue.path.join('.')).join(', ');
    throw new Error(`Invalid environment variables: ${fields}`);
  }
  return {
    apiUrl: withoutTrailingSlash(parsed.data.VITE_API_URL),
    paymentGatewayBaseUrl: withoutTrailingSlash(parsed.data.VITE_PAYMENT_GATEWAY_BASE_URL),
    paymentPublicKey: parsed.data.VITE_PAYMENT_PUBLIC_KEY,
    fees: {
      baseFeeInCents: parsed.data.VITE_BASE_FEE_IN_CENTS,
      deliveryFeeInCents: parsed.data.VITE_DELIVERY_FEE_IN_CENTS,
    },
  };
};
