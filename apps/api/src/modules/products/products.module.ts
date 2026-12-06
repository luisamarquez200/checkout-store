import type { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { Module } from '@nestjs/common';
import type { TableNames } from '@shared/infrastructure/dynamodb/tables';
import { DYNAMODB_CLIENT, TABLE_NAMES } from '@shared/infrastructure/tokens';
import { GetProductUseCase } from '@modules/products/application/get-product.use-case';
import { ListProductsUseCase } from '@modules/products/application/list-products.use-case';
import type { ProductRepositoryPort } from '@modules/products/domain/product-repository.port';
import { ProductsController } from '@modules/products/infrastructure/http/products.controller';
import { DynamoProductRepository } from '@modules/products/infrastructure/persistence/dynamo-product.repository';
import { PRODUCT_REPOSITORY } from './products.tokens';

@Module({
  controllers: [ProductsController],
  providers: [
    {
      provide: PRODUCT_REPOSITORY,
      useFactory: (client: DynamoDBDocumentClient, tables: TableNames) =>
        new DynamoProductRepository(client, tables.products),
      inject: [DYNAMODB_CLIENT, TABLE_NAMES],
    },
    {
      provide: ListProductsUseCase,
      useFactory: (products: ProductRepositoryPort) => new ListProductsUseCase(products),
      inject: [PRODUCT_REPOSITORY],
    },
    {
      provide: GetProductUseCase,
      useFactory: (products: ProductRepositoryPort) => new GetProductUseCase(products),
      inject: [PRODUCT_REPOSITORY],
    },
  ],
  exports: [PRODUCT_REPOSITORY],
})
export class ProductsModule {}
