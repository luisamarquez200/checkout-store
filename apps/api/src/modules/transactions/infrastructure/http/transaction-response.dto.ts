import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { DeliveryAddressResponseDto } from '@modules/deliveries/infrastructure/http/delivery-response.dto';
import { CardBrand } from '@modules/transactions/domain/card-summary.value-object';
import {
  FulfillmentStatus,
  TransactionStatus,
} from '@modules/transactions/domain/transaction.entity';
import { Currency } from '@shared/domain/money.value-object';

// Response schemas only: instances are object literals built by the mapper, hence the `!`.
export class AmountsResponseDto {
  @ApiProperty({ example: 34_990_000 }) productAmountInCents!: number;
  @ApiProperty({ example: 500_000 }) baseFeeInCents!: number;
  @ApiProperty({ example: 800_000 }) deliveryFeeInCents!: number;
  @ApiProperty({ example: 36_290_000 }) totalInCents!: number;
}

export class CardSummaryResponseDto {
  @ApiProperty({ enum: CardBrand }) brand!: CardBrand;
  @ApiProperty({ example: '4242' }) lastFour!: string;
}

export class TransactionResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ example: 'CS-MIKX2Z1A-9F3A01BC' }) reference!: string;
  @ApiProperty({ format: 'uuid' }) productId!: string;
  @ApiProperty({ format: 'uuid' }) customerId!: string;
  @ApiProperty({ example: 1 }) quantity!: number;
  @ApiProperty({ type: AmountsResponseDto }) amounts!: AmountsResponseDto;
  @ApiProperty({ enum: Currency }) currency!: Currency;
  @ApiProperty({ enum: TransactionStatus }) status!: TransactionStatus;
  @ApiProperty({ type: CardSummaryResponseDto }) card!: CardSummaryResponseDto;
  @ApiProperty({ type: DeliveryAddressResponseDto }) deliveryAddress!: DeliveryAddressResponseDto;
  @ApiPropertyOptional() externalId?: string;
  @ApiPropertyOptional() statusMessage?: string;
  @ApiPropertyOptional({ enum: FulfillmentStatus }) fulfillmentStatus?: FulfillmentStatus;
  @ApiPropertyOptional({ format: 'uuid' }) deliveryId?: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
}
