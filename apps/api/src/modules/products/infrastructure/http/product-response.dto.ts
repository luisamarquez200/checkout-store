import { ApiProperty } from '@nestjs/swagger';
import { Currency } from '@shared/domain/money.value-object';

export interface ProductResponse {
  id: string;
  name: string;
  description: string;
  priceInCents: number;
  currency: Currency;
  stock: number;
  imageUrl: string;
}

// Swagger schema of ProductResponse; never instantiated, hence the `!`.
export class ProductResponseDto implements ProductResponse {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ example: 'Audífonos inalámbricos' }) name!: string;
  @ApiProperty() description!: string;
  @ApiProperty({ description: 'Unit price in COP cents', example: 34_990_000 })
  priceInCents!: number;
  @ApiProperty({ enum: Currency }) currency!: Currency;
  @ApiProperty({ example: 8 }) stock!: number;
  @ApiProperty({ example: '/images/products/headphones.webp' }) imageUrl!: string;
}
