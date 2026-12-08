import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  type DeliveryAddressResponse,
  DeliveryAddressResponseDto,
} from '@modules/deliveries/infrastructure/http/delivery-response.dto';
import { CardBrand } from '@modules/transactions/domain/card-summary.value-object';
import {
  FulfillmentStatus,
  TransactionStatus,
} from '@modules/transactions/domain/transaction.entity';
import { Currency } from '@shared/domain/money.value-object';

export interface AmountsResponse {
  productAmountInCents: number;
  baseFeeInCents: number;
  deliveryFeeInCents: number;
  totalInCents: number;
}

export interface CardSummaryResponse {
  brand: CardBrand;
  lastFour: string;
}

export interface TransactionResponse {
  id: string;
  reference: string;
  productId: string;
  customerId: string;
  quantity: number;
  amounts: AmountsResponse;
  currency: Currency;
  status: TransactionStatus;
  card: CardSummaryResponse;
  deliveryAddress: DeliveryAddressResponse;
  externalId?: string;
  statusMessage?: string;
  fulfillmentStatus?: FulfillmentStatus;
  deliveryId?: string;
  createdAt: string;
  updatedAt: string;
}

// Swagger schemas of the responses above; never instantiated, hence the `!`.
export class AmountsResponseDto implements AmountsResponse {
  @ApiProperty({ example: 34_990_000 }) productAmountInCents!: number;
  @ApiProperty({ example: 500_000 }) baseFeeInCents!: number;
  @ApiProperty({ example: 800_000 }) deliveryFeeInCents!: number;
  @ApiProperty({ example: 36_290_000 }) totalInCents!: number;
}

export class CardSummaryResponseDto implements CardSummaryResponse {
  @ApiProperty({ enum: CardBrand }) brand!: CardBrand;
  @ApiProperty({ example: '4242' }) lastFour!: string;
}

export class TransactionResponseDto implements TransactionResponse {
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
