import type { Fees } from '../modules/transactions/domain/amounts';
import { combine, err, ok, type Result } from '../shared/result';
import type { FieldValidation } from '../shared/validation';

export const APP_CONFIG = Symbol('APP_CONFIG');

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

export const LOG_LEVELS = ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'] as const;
export type LogLevel = (typeof LOG_LEVELS)[number];

export interface AppConfig {
  port: number;
  logLevel: LogLevel;
  corsOrigins: string[];
  fees: Fees;
  dynamo: DynamoConfig;
  paymentGateway: PaymentGatewayConfig;
}

type Env = Record<string, string | undefined>;

const required = (env: Env, name: string): FieldValidation<string> => {
  const value = env[name]?.trim();
  return value ? ok(value) : err([`${name} is required`]);
};

const optional = (env: Env, name: string): FieldValidation<string | undefined> =>
  ok(env[name]?.trim() || undefined);

const integer = (env: Env, name: string, fallback: number): FieldValidation<number> => {
  const raw = env[name]?.trim();
  if (!raw) return ok(fallback);
  const value = Number(raw);
  return Number.isSafeInteger(value) && value >= 0
    ? ok(value)
    : err([`${name} must be a non-negative integer`]);
};

const logLevel = (env: Env): FieldValidation<LogLevel> => {
  const value = env.LOG_LEVEL?.trim() || 'info';
  const level = LOG_LEVELS.find((candidate) => candidate === value);
  return level ? ok(level) : err([`LOG_LEVEL must be one of ${LOG_LEVELS.join(', ')}`]);
};

const url = (env: Env, name: string): FieldValidation<string> => {
  const value = required(env, name);
  if (!value.ok) return value;
  return URL.canParse(value.value)
    ? ok(value.value.replace(/\/+$/, ''))
    : err([`${name} must be a URL`]);
};

export const loadConfig = (env: Env): Result<AppConfig, string[]> => {
  const validated = combine([
    integer(env, 'PORT', 3000),
    logLevel(env),
    required(env, 'CORS_ORIGIN'),
    integer(env, 'BASE_FEE_IN_CENTS', 500_000),
    integer(env, 'DELIVERY_FEE_IN_CENTS', 800_000),
    required(env, 'AWS_REGION'),
    optional(env, 'DYNAMODB_ENDPOINT'),
    required(env, 'DYNAMODB_TABLE_PREFIX'),
    url(env, 'PAYMENT_GATEWAY_BASE_URL'),
    required(env, 'PAYMENT_GATEWAY_PUBLIC_KEY'),
    required(env, 'PAYMENT_GATEWAY_PRIVATE_KEY'),
    required(env, 'PAYMENT_GATEWAY_INTEGRITY_SECRET'),
    required(env, 'PAYMENT_GATEWAY_EVENTS_SECRET'),
    integer(env, 'PAYMENT_GATEWAY_TIMEOUT_MS', 10_000),
  ]);
  if (!validated.ok) return validated;

  const [
    port,
    level,
    corsOrigin,
    baseFeeInCents,
    deliveryFeeInCents,
    region,
    endpoint,
    tablePrefix,
    baseUrl,
    publicKey,
    privateKey,
    integritySecret,
    eventsSecret,
    timeoutMs,
  ] = validated.value;

  return ok({
    port,
    logLevel: level,
    corsOrigins: corsOrigin.split(',').map((origin) => origin.trim()),
    fees: { baseFeeInCents, deliveryFeeInCents },
    dynamo: { region, endpoint, tablePrefix },
    paymentGateway: { baseUrl, publicKey, privateKey, integritySecret, eventsSecret, timeoutMs },
  });
};
