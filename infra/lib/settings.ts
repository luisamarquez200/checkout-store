import path from 'node:path';

export const PROJECT = 'checkout-store';
export const STAGE = 'prod';
export const TABLE_PREFIX = `${PROJECT}-${STAGE}`;

/** SecureString parameters with the gateway keys, created out of band (never in templates). */
export const SECRETS_PATH = `/${PROJECT}/${STAGE}`;

/**
 * Sandbox URL of the payment gateway, from the environment (the deploy workflow takes it from a
 * GitHub repository variable). Only https URLs are accepted: the browser calls it to tokenize.
 */
export const readPaymentGatewayBaseUrl = (env: NodeJS.ProcessEnv = process.env): URL => {
  const value = env.PAYMENT_GATEWAY_BASE_URL;
  if (!value) throw new Error('PAYMENT_GATEWAY_BASE_URL is required to synthesize the stacks');
  const url = new URL(value);
  if (url.protocol !== 'https:') throw new Error('PAYMENT_GATEWAY_BASE_URL must use https');
  return url;
};

export const FEES_IN_CENTS = { base: 500_000, delivery: 800_000 } as const;

export const REPO_ROOT = path.resolve(__dirname, '..', '..');
export const API_BUNDLE_ENTRY = path.join(REPO_ROOT, 'apps', 'api', 'dist', 'lambda.js');
export const WEB_DIST = path.join(REPO_ROOT, 'apps', 'web', 'dist');

/** The account's organization policy only allows the regional services in us-east-2. */
export const DEPLOY_REGION = 'us-east-2';
