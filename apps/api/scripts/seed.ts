import { BatchWriteCommand } from '@aws-sdk/lib-dynamodb';
import { createDynamoDocumentClient } from '@shared/infrastructure/dynamodb/dynamodb.client';
import { buildTableNames } from '@shared/infrastructure/dynamodb/tables';
import { requireDynamoConfig } from './script-config';
import { SEED_PRODUCTS } from './seed-products';

async function main(): Promise<void> {
  const env = requireDynamoConfig();
  const client = createDynamoDocumentClient(env);
  const { products } = buildTableNames(env.tablePrefix);

  await client.send(
    new BatchWriteCommand({
      RequestItems: {
        [products]: SEED_PRODUCTS.map((product) => ({ PutRequest: { Item: product } })),
      },
    }),
  );
  process.stdout.write(`Seeded ${SEED_PRODUCTS.length} products into ${products}\n`);
}

main().catch((error: unknown) => {
  process.stderr.write(`Seed failed: ${String(error)}\n`);
  process.exitCode = 1;
});
