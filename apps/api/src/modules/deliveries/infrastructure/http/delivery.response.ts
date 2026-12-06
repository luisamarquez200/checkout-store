import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type {
  Delivery,
  DeliveryAddress,
  DeliveryStatus,
} from '@/modules/deliveries/domain/delivery';

export class DeliveryAddressResponse implements DeliveryAddress {
  @ApiProperty({ example: 'Calle 10 # 20-30' }) addressLine!: string;
  @ApiProperty({ example: 'Medellín' }) city!: string;
  @ApiProperty({ example: 'Antioquia' }) region!: string;
  @ApiPropertyOptional({ example: '050021' }) postalCode?: string;
}

export class DeliveryResponse implements Delivery {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'uuid' }) transactionId!: string;
  @ApiProperty({ format: 'uuid' }) customerId!: string;
  @ApiProperty({ format: 'uuid' }) productId!: string;
  @ApiProperty({ example: 1 }) quantity!: number;
  @ApiProperty({ type: DeliveryAddressResponse }) address!: DeliveryAddressResponse;
  @ApiProperty({ enum: ['PENDING'] }) status!: DeliveryStatus;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
}
