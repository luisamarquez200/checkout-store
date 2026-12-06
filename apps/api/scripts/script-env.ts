export interface ScriptDynamoEnv {
  region: string;
  endpoint?: string;
  tablePrefix: string;
}

export const readDynamoEnv = (): ScriptDynamoEnv => ({
  region: process.env.AWS_REGION ?? 'us-east-1',
  endpoint: process.env.DYNAMODB_ENDPOINT || undefined,
  tablePrefix: process.env.DYNAMODB_TABLE_PREFIX ?? 'checkout-store-dev',
});
