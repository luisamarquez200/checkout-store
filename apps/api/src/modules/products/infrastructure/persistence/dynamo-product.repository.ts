import type { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import type { Product } from '@modules/products/domain/product.entity';
import type { ProductRepositoryPort } from '@modules/products/domain/product-repository.port';
import type { InfrastructureError } from '@shared/domain-error';
import { DynamoRepository } from '@shared/infrastructure/dynamodb/dynamo.repository';
import { map, type Result } from '@shared/result';
import { productItemMapper } from './product-item.mapper';

export class DynamoProductRepository
  extends DynamoRepository<Product>
  implements ProductRepositoryPort
{
  constructor(client: DynamoDBDocumentClient, tableName: string) {
    super(client, tableName, productItemMapper);
  }

  async findAll(): Promise<Result<Product[], InfrastructureError>> {
    return map(await this.scanAll(), (products) =>
      [...products].sort((a, b) => a.name.localeCompare(b.name)),
    );
  }

  findById(id: string): Promise<Result<Product | null, InfrastructureError>> {
    return this.getById(id);
  }
}
