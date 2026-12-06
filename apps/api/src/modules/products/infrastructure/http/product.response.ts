import { ApiProperty } from '@nestjs/swagger';
import type { Product } from '@/modules/products/domain/product';

export class ProductResponse implements Product {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ example: 'Audífonos inalámbricos' }) name!: string;
  @ApiProperty() description!: string;
  @ApiProperty({ description: 'Unit price in COP cents', example: 34_990_000 })
  priceInCents!: number;
  @ApiProperty({ enum: ['COP'] }) currency!: 'COP';
  @ApiProperty({ example: 8 }) stock!: number;
  @ApiProperty({ example: '/images/products/headphones.webp' }) imageUrl!: string;
}
