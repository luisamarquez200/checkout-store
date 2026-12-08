import { type DynamoConfig, loadDynamoConfig } from '@config/app-config';

export const requireDynamoConfig = (): DynamoConfig => {
  const config = loadDynamoConfig();
  if (!config.ok) throw new Error(`Invalid configuration: ${config.error.join(', ')}`);
  return config.value;
};
