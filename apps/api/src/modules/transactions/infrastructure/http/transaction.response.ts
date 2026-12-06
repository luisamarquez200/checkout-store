import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { DeliveryAddressResponse } from '@/modules/deliveries/infrastructure/http/delivery.response';
import type { TransactionAmounts } from '@/modules/transactions/domain/amounts';
import type {
  CardBrand,
  CardSummary,
  FulfillmentStatus,
  Transaction,
  TransactionStatus,
} from '@/modules/transactions/domain/transaction';

class AmountsResponse implements TransactionAmounts {
  @ApiProperty({ example: 34_990_000 }) productAmountInCents!: number;
  @ApiProperty({ example: 500_000 }) baseFeeInCents!: number;
  @ApiProperty({ example: 800_000 }) deliveryFeeInCents!: number;
  @ApiProperty({ example: 36_290_000 }) totalInCents!: number;
}

class CardSummaryResponse implements CardSummary {
  @ApiProperty({ enum: ['VISA', 'MASTERCARD'] }) brand!: CardBrand;
  @ApiProperty({ example: '4242' }) lastFour!: string;
}

export class TransactionResponse implements Transaction {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ example: 'CS-MIKX2Z1A-9F3A01BC' }) reference!: string;
  @ApiProperty({ format: 'uuid' }) productId!: string;
  @ApiProperty({ format: 'uuid' }) customerId!: string;
  @ApiProperty({ example: 1 }) quantity!: number;
  @ApiProperty({ type: AmountsResponse }) amounts!: AmountsResponse;
  @ApiProperty({ enum: ['COP'] }) currency!: 'COP';
  @ApiProperty({ enum: ['PENDING', 'APPROVED', 'DECLINED', 'VOIDED', 'ERROR'] })
  status!: TransactionStatus;
  @ApiProperty({ type: CardSummaryResponse }) card!: CardSummaryResponse;
  @ApiProperty({ type: DeliveryAddressResponse }) deliveryAddress!: DeliveryAddressResponse;
  @ApiPropertyOptional() externalId?: string;
  @ApiPropertyOptional() statusMessage?: string;
  @ApiPropertyOptional({ enum: ['FULFILLED', 'OUT_OF_STOCK'] })
  fulfillmentStatus?: FulfillmentStatus;
  @ApiPropertyOptional({ format: 'uuid' }) deliveryId?: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
}
