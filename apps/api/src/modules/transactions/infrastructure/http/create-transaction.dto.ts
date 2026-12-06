import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEmail,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import type { CreateTransactionCommand } from '@/modules/transactions/application/create-transaction.use-case';
import type { CardBrand } from '@/modules/transactions/domain/transaction';

export class CustomerDto {
  @ApiProperty({ example: 'Ana Gómez' })
  @IsString()
  @Length(3, 100)
  fullName!: string;

  @ApiProperty({ example: 'ana@example.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: '3001234567' })
  @Matches(/^\+?\d{7,15}$/)
  phone!: string;
}

export class DeliveryAddressDto {
  @ApiProperty({ example: 'Calle 10 # 20-30' })
  @IsString()
  @Length(5, 200)
  addressLine!: string;

  @ApiProperty({ example: 'Medellín' })
  @IsString()
  @Length(2, 80)
  city!: string;

  @ApiProperty({ example: 'Antioquia' })
  @IsString()
  @Length(2, 80)
  region!: string;

  @ApiPropertyOptional({ example: '050021' })
  @IsOptional()
  @Matches(/^\d{6}$/)
  postalCode?: string;
}

export class CardSummaryDto {
  @ApiProperty({ enum: ['VISA', 'MASTERCARD'] })
  @IsIn(['VISA', 'MASTERCARD'])
  brand!: CardBrand;

  @ApiProperty({ example: '4242' })
  @Matches(/^\d{4}$/)
  lastFour!: string;
}

/** Only tokens and the card summary: card number and CVC never reach the backend. */
export class PaymentDto {
  @ApiProperty({ description: 'Card token created by the frontend with the public key' })
  @IsString()
  @Length(1, 1000)
  cardToken!: string;

  @ApiProperty({ description: 'Merchant terms acceptance token' })
  @IsString()
  @Length(1, 1000)
  acceptanceToken!: string;

  @ApiProperty({ description: 'Personal data authorization acceptance token' })
  @IsString()
  @Length(1, 1000)
  personalDataAuthToken!: string;

  @ApiProperty({ minimum: 1, maximum: 36, example: 1 })
  @IsInt()
  @Min(1)
  @Max(36)
  installments!: number;

  @ApiProperty({ type: CardSummaryDto })
  @ValidateNested()
  @Type(() => CardSummaryDto)
  card!: CardSummaryDto;
}

export class CreateTransactionDto implements CreateTransactionCommand {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  productId!: string;

  @ApiPropertyOptional({ minimum: 1, maximum: 100, default: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  quantity?: number;

  @ApiProperty({ type: CustomerDto })
  @ValidateNested()
  @Type(() => CustomerDto)
  customer!: CustomerDto;

  @ApiProperty({ type: DeliveryAddressDto })
  @ValidateNested()
  @Type(() => DeliveryAddressDto)
  deliveryAddress!: DeliveryAddressDto;

  @ApiProperty({ type: PaymentDto })
  @ValidateNested()
  @Type(() => PaymentDto)
  payment!: PaymentDto;
}
