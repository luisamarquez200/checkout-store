import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { type AppConfig, loadConfig } from '@config/app-config';

const ENV_FILE = '.env';
const SANDBOX_URL = /sandbox/i;
/** The sandbox issues `*_test_` or `*_stagtest_` keys; production keys never pass. */
const TEST_PUBLIC_KEY = /^pub_(stag)?test_/;
const TEST_PRIVATE_KEY = /^prv_(stag)?test_/;

/**
 * Reads apps/api/.env and refuses anything that is not DynamoDB local plus the gateway sandbox
 * with test keys. Every run gets its own table prefix, so it never touches the dev tables.
 */
export const loadIntegrationConfig = (): AppConfig => {
  // Jest gives each test file its own process.env copy, so the file is parsed explicitly.
  if (!existsSync(ENV_FILE)) throw new Error('Integration tests need apps/api/.env');
  const loaded = loadConfig(parseEnv(readFileSync(ENV_FILE, 'utf8')));
  if (!loaded.ok) {
    throw new Error(`Integration tests need apps/api/.env: ${loaded.error.join(', ')}`);
  }
  const { dynamo, paymentGateway } = loaded.value;
  if (!dynamo.endpoint) throw new Error('Integration tests only run against DynamoDB local');
  if (!SANDBOX_URL.test(paymentGateway.baseUrl)) {
    throw new Error('Integration tests only run against the payment gateway sandbox');
  }
  if (
    !TEST_PUBLIC_KEY.test(paymentGateway.publicKey) ||
    !TEST_PRIVATE_KEY.test(paymentGateway.privateKey)
  ) {
    throw new Error('Integration tests only run with sandbox test keys');
  }
  return {
    ...loaded.value,
    logLevel: 'silent',
    dynamo: { ...dynamo, tablePrefix: `checkout-store-it-${randomUUID().slice(0, 8)}` },
  };
};
