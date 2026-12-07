import { ConditionalCheckFailedException } from '@aws-sdk/client-dynamodb';
import { BatchWriteCommand, type DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';
import { Product } from '@modules/products';
import { productItemMapper } from '@modules/products/infrastructure/persistence/product-item.mapper';
import { Money } from '@shared/domain/money.value-object';
import { createDynamoDocumentClient } from '@shared/infrastructure/dynamodb/dynamodb.client';
import { buildTableNames } from '@shared/infrastructure/dynamodb/tables';
import { andThen, type Result } from '@shared/result';
import type { DomainError } from '@shared/domain-error';
import { requireDynamoConfig } from './script-config';
import { SEED_PRODUCTS, type SeedProduct } from './seed-products';

const toProduct = ({ priceInCents, ...data }: SeedProduct): Result<Product, DomainError> =>
  andThen(Money.create(priceInCents), (price) => Product.create({ ...data, price }));

const buildSeedItems = (): Record<string, unknown>[] =>
  SEED_PRODUCTS.map((seed) => {
    const product = toProduct(seed);
    if (!product.ok) throw new Error(`Invalid seed product ${seed.id}`);
    return productItemMapper.toItem(product.value);
  });

/** `--only-missing`: deploys create absent products and never reset the stock of existing ones. */
const ONLY_MISSING_FLAG = '--only-missing';

const restoreAll = async (
  client: DynamoDBDocumentClient,
  table: string,
  items: Record<string, unknown>[],
) => {
  await client.send(
    new BatchWriteCommand({
      RequestItems: { [table]: items.map((Item) => ({ PutRequest: { Item } })) },
    }),
  );
  return items.length;
};

const createMissing = async (
  client: DynamoDBDocumentClient,
  table: string,
  items: Record<string, unknown>[],
) => {
  let created = 0;
  for (const Item of items) {
    try {
      await client.send(
        new PutCommand({
          TableName: table,
          Item,
          ConditionExpression: 'attribute_not_exists(id)',
        }),
      );
      created += 1;
    } catch (error: unknown) {
      if (!(error instanceof ConditionalCheckFailedException)) throw error;
    }
  }
  return created;
};

/**
 * Puts every product by its fixed id, so running it twice restores the stock without duplicates.
 * With `--only-missing` it only creates the products that do not exist yet.
 */
async function main(): Promise<void> {
  const config = requireDynamoConfig();
  const client = createDynamoDocumentClient(config);
  const { products } = buildTableNames(config.tablePrefix);
  const items = buildSeedItems();
  const onlyMissing = process.argv.includes(ONLY_MISSING_FLAG);

  const written = onlyMissing
    ? await createMissing(client, products, items)
    : await restoreAll(client, products, items);
  const action = onlyMissing ? 'Created missing' : 'Seeded';
  process.stdout.write(`${action} ${String(written)} products into ${products}\n`);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`Seed failed: ${message}\n`);
  process.exitCode = 1;
});
