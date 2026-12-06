import { z } from 'zod';

export interface AppEnv {
  apiUrl: string;
  paymentGatewayBaseUrl: string;
  paymentPublicKey: string;
}

const envSchema = z.object({
  VITE_API_URL: z.url(),
  VITE_PAYMENT_GATEWAY_BASE_URL: z.url(),
  VITE_PAYMENT_PUBLIC_KEY: z.string().regex(/^pub_/, 'must be a public key'),
});

/** Fails fast with every invalid variable: the app cannot work with a partial configuration. */
export const parseEnv = (raw: unknown): AppEnv => {
  const parsed = envSchema.safeParse(raw);
  if (!parsed.success) {
    const fields = parsed.error.issues.map((issue) => issue.path.join('.')).join(', ');
    throw new Error(`Invalid environment variables: ${fields}`);
  }
  return {
    apiUrl: parsed.data.VITE_API_URL.replace(/\/$/, ''),
    paymentGatewayBaseUrl: parsed.data.VITE_PAYMENT_GATEWAY_BASE_URL.replace(/\/$/, ''),
    paymentPublicKey: parsed.data.VITE_PAYMENT_PUBLIC_KEY,
  };
};
