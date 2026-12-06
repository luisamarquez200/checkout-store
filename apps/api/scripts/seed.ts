import { BatchWriteCommand } from '@aws-sdk/lib-dynamodb';
import { Product } from '@modules/products/domain/product.entity';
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

/** Puts every product by its fixed id, so running it twice restores the stock without duplicates. */
async function main(): Promise<void> {
  const config = requireDynamoConfig();
  const client = createDynamoDocumentClient(config);
  const { products } = buildTableNames(config.tablePrefix);
  const items = buildSeedItems();

  await client.send(
    new BatchWriteCommand({
      RequestItems: { [products]: items.map((Item) => ({ PutRequest: { Item } })) },
    }),
  );
  process.stdout.write(`Seeded ${items.length} products into ${products}\n`);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`Seed failed: ${message}\n`);
  process.exitCode = 1;
});
