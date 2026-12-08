import { existsSync } from 'node:fs';
import { z } from 'zod';
import type { FeesInCents } from '@modules/transactions';
import { err, ok, type Result } from '@shared/result';

export const APP_CONFIG = Symbol('APP_CONFIG');

export const LOG_LEVELS = ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'] as const;
export type LogLevel = (typeof LOG_LEVELS)[number];

const DEFAULT_PORT = 3000;
const DEFAULT_LOG_LEVEL: LogLevel = 'info';
const DEFAULT_BASE_FEE_IN_CENTS = 500_000;
const DEFAULT_DELIVERY_FEE_IN_CENTS = 800_000;
const DEFAULT_GATEWAY_TIMEOUT_MS = 10_000;
const LOCAL_ENV_FILE = '.env';

export interface DynamoConfig {
  region: string;
  endpoint?: string;
  tablePrefix: string;
}

export interface PaymentGatewayConfig {
  baseUrl: string;
  publicKey: string;
  privateKey: string;
  integritySecret: string;
  eventsSecret: string;
  timeoutMs: number;
}

export interface AppConfig {
  port: number;
  logLevel: LogLevel;
  corsOrigins: string[];
  fees: FeesInCents;
  dynamo: DynamoConfig;
  paymentGateway: PaymentGatewayConfig;
}

type Environment = Record<string, string | undefined>;

const blankToUndefined = (value: unknown): unknown =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;

const requiredText = z.preprocess(blankToUndefined, z.string({ error: 'is required' }).trim());
const optionalText = z.preprocess(blankToUndefined, z.string().trim().optional());
const nonNegativeInteger = (fallback: number) =>
  z.preprocess(
    blankToUndefined,
    z.coerce
      .number()
      .int({ error: 'must be a non-negative integer' })
      .nonnegative({ error: 'must be a non-negative integer' })
      .default(fallback),
  );
const baseUrl = z.preprocess(
  blankToUndefined,
  z
    .url({ error: (issue) => (issue.input === undefined ? 'is required' : 'must be a URL') })
    .transform((value) => value.replace(/\/+$/, '')),
);

const dynamoFields = {
  AWS_REGION: requiredText,
  DYNAMODB_ENDPOINT: optionalText,
  DYNAMODB_TABLE_PREFIX: requiredText,
};

const toDynamoConfig = (env: z.infer<z.ZodObject<typeof dynamoFields>>): DynamoConfig => ({
  region: env.AWS_REGION,
  endpoint: env.DYNAMODB_ENDPOINT,
  tablePrefix: env.DYNAMODB_TABLE_PREFIX,
});

const dynamoSchema = z.object(dynamoFields).transform(toDynamoConfig);

const appSchema = z
  .object({
    PORT: nonNegativeInteger(DEFAULT_PORT),
    LOG_LEVEL: z.preprocess(
      blankToUndefined,
      z
        .enum(LOG_LEVELS, { error: `must be one of ${LOG_LEVELS.join(', ')}` })
        .default(DEFAULT_LOG_LEVEL),
    ),
    /** Optional: behind CloudFront the web and the API share one origin and need no CORS. */
    CORS_ORIGIN: optionalText,
    BASE_FEE_IN_CENTS: nonNegativeInteger(DEFAULT_BASE_FEE_IN_CENTS),
    DELIVERY_FEE_IN_CENTS: nonNegativeInteger(DEFAULT_DELIVERY_FEE_IN_CENTS),
    PAYMENT_GATEWAY_BASE_URL: baseUrl,
    PAYMENT_GATEWAY_PUBLIC_KEY: requiredText,
    PAYMENT_GATEWAY_PRIVATE_KEY: requiredText,
    PAYMENT_GATEWAY_INTEGRITY_SECRET: requiredText,
    PAYMENT_GATEWAY_EVENTS_SECRET: requiredText,
    PAYMENT_GATEWAY_TIMEOUT_MS: nonNegativeInteger(DEFAULT_GATEWAY_TIMEOUT_MS),
    ...dynamoFields,
  })
  .transform((env): AppConfig => ({
    port: env.PORT,
    logLevel: env.LOG_LEVEL,
    corsOrigins: (env.CORS_ORIGIN ?? '')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
    fees: {
      baseFeeInCents: env.BASE_FEE_IN_CENTS,
      deliveryFeeInCents: env.DELIVERY_FEE_IN_CENTS,
    },
    dynamo: toDynamoConfig(env),
    paymentGateway: {
      baseUrl: env.PAYMENT_GATEWAY_BASE_URL,
      publicKey: env.PAYMENT_GATEWAY_PUBLIC_KEY,
      privateKey: env.PAYMENT_GATEWAY_PRIVATE_KEY,
      integritySecret: env.PAYMENT_GATEWAY_INTEGRITY_SECRET,
      eventsSecret: env.PAYMENT_GATEWAY_EVENTS_SECRET,
      timeoutMs: env.PAYMENT_GATEWAY_TIMEOUT_MS,
    },
  }));

const parseWith = <T>(schema: z.ZodType<T>, env: Environment): Result<T, string[]> => {
  const parsed = schema.safeParse(env);
  if (parsed.success) return ok(parsed.data);
  return err(parsed.error.issues.map((issue) => `${issue.path.join('.')} ${issue.message}`));
};

/** The only place that reads `process.env`; a local `.env` file is loaded when present. */
const readEnvironment = (): Environment => {
  if (existsSync(LOCAL_ENV_FILE)) process.loadEnvFile(LOCAL_ENV_FILE);
  return process.env;
};

export const loadConfig = (env: Environment = readEnvironment()): Result<AppConfig, string[]> =>
  parseWith(appSchema, env);

export const loadDynamoConfig = (
  env: Environment = readEnvironment(),
): Result<DynamoConfig, string[]> => parseWith(dynamoSchema, env);
