import { type DynamoDBDocumentClient, GetCommand, paginateScan } from '@aws-sdk/lib-dynamodb';
import type { InfrastructureError } from '../../../../shared/domain-error';
import { dynamoCall } from '../../../../shared/infrastructure/dynamodb/dynamo-call';
import { ok, type Result } from '../../../../shared/result';
import type { Product } from '../../domain/product';
import type { ProductRepositoryPort } from '../../domain/product-repository.port';

export class DynamoProductRepository implements ProductRepositoryPort {
  constructor(
    private readonly client: DynamoDBDocumentClient,
    private readonly tableName: string,
  ) {}

  findAll(): Promise<Result<Product[], InfrastructureError>> {
    return dynamoCall('products.findAll', async () => {
      const products: Product[] = [];
      for await (const page of paginateScan(
        { client: this.client },
        { TableName: this.tableName },
      )) {
        products.push(...((page.Items ?? []) as Product[]));
      }
      return ok(products.sort((a, b) => a.name.localeCompare(b.name)));
    });
  }

  findById(id: string): Promise<Result<Product | null, InfrastructureError>> {
    return dynamoCall('products.findById', async () => {
      const { Item } = await this.client.send(
        new GetCommand({ TableName: this.tableName, Key: { id } }),
      );
      return ok((Item as Product | undefined) ?? null);
    });
  }
}
