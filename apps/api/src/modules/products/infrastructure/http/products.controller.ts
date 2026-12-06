import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiNotFoundResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { unwrapOrThrow } from '../../../../shared/infrastructure/http/to-http-exception';
import { GetProductUseCase } from '../../application/get-product.use-case';
import { ListProductsUseCase } from '../../application/list-products.use-case';
import type { Product } from '../../domain/product';
import { ProductResponse } from './product.response';

@ApiTags('products')
@Controller('products')
export class ProductsController {
  constructor(
    private readonly listProducts: ListProductsUseCase,
    private readonly getProduct: GetProductUseCase,
  ) {}

  @Get()
  @ApiOkResponse({ type: [ProductResponse] })
  async list(): Promise<Product[]> {
    return unwrapOrThrow(await this.listProducts.execute());
  }

  @Get(':id')
  @ApiOkResponse({ type: ProductResponse })
  @ApiNotFoundResponse()
  async findOne(@Param('id', ParseUUIDPipe) id: string): Promise<Product> {
    return unwrapOrThrow(await this.getProduct.execute(id));
  }
}
