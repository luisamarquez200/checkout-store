import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiNotFoundResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { GetProductUseCase } from '@modules/products/application/get-product.use-case';
import { ListProductsUseCase } from '@modules/products/application/list-products.use-case';
import { unwrapOrThrow } from '@shared/infrastructure/http/to-http-exception';
import { type ProductResponse, ProductResponseDto } from './product-response.dto';
import { toProductResponse } from './product-response.mapper';

@ApiTags('products')
@Controller('products')
export class ProductsController {
  constructor(
    private readonly listProducts: ListProductsUseCase,
    private readonly getProduct: GetProductUseCase,
  ) {}

  @Get()
  @ApiOkResponse({ type: [ProductResponseDto] })
  async list(): Promise<ProductResponse[]> {
    return unwrapOrThrow(await this.listProducts.execute()).map(toProductResponse);
  }

  @Get(':id')
  @ApiOkResponse({ type: ProductResponseDto })
  @ApiNotFoundResponse()
  async findOne(@Param('id', ParseUUIDPipe) id: string): Promise<ProductResponse> {
    return toProductResponse(unwrapOrThrow(await this.getProduct.execute(id)));
  }
}
