import { GetParametersByPathCommand, SSMClient } from '@aws-sdk/client-ssm';
import { err, type Result } from '@shared/result';
import { type AppConfig, loadConfig } from './app-config';

/** SSM path with the gateway secrets, e.g. `/checkout-store/prod`. */
export const SECRETS_PATH_VARIABLE = 'PAYMENT_GATEWAY_SECRETS_PATH';

/** Only these parameter names are read from SSM; anything else under the path is ignored. */
export const SECRET_NAMES = [
  'PAYMENT_GATEWAY_PUBLIC_KEY',
  'PAYMENT_GATEWAY_PRIVATE_KEY',
  'PAYMENT_GATEWAY_INTEGRITY_SECRET',
  'PAYMENT_GATEWAY_EVENTS_SECRET',
] as const;

type Environment = Record<string, string | undefined>;

const isSecretName = (name: string): name is (typeof SECRET_NAMES)[number] =>
  SECRET_NAMES.some((secret) => secret === name);

/** Reads the SecureString parameters under `path`, keyed by their last path segment. */
export const readSecrets = async (ssm: SSMClient, path: string): Promise<Environment> => {
  const secrets: Environment = {};
  let nextToken: string | undefined;
  do {
    const page = await ssm.send(
      new GetParametersByPathCommand({ Path: path, WithDecryption: true, NextToken: nextToken }),
    );
    for (const { Name = '', Value } of page.Parameters ?? []) {
      const name = Name.slice(Name.lastIndexOf('/') + 1);
      if (isSecretName(name)) secrets[name] = Value;
    }
    nextToken = page.NextToken;
  } while (nextToken);
  return secrets;
};

/** Lambda configuration: plain settings from the environment, gateway secrets from SSM. */
export const loadLambdaConfig = async (
  env: Environment = process.env,
  ssm: SSMClient = new SSMClient({}),
): Promise<Result<AppConfig, string[]>> => {
  const path = env[SECRETS_PATH_VARIABLE];
  if (!path) return err([`${SECRETS_PATH_VARIABLE} is required`]);
  return loadConfig({ ...env, ...(await readSecrets(ssm, path)) });
};
