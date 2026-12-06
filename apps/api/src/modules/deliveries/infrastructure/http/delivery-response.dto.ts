import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { DeliveryStatus } from '@modules/deliveries/domain/delivery.entity';

export interface DeliveryAddressResponse {
  addressLine: string;
  city: string;
  region: string;
  postalCode?: string;
}

export interface DeliveryResponse {
  id: string;
  transactionId: string;
  customerId: string;
  productId: string;
  quantity: number;
  address: DeliveryAddressResponse;
  status: DeliveryStatus;
  createdAt: string;
}

// Swagger schemas of the responses above; never instantiated, hence the `!`.
export class DeliveryAddressResponseDto implements DeliveryAddressResponse {
  @ApiProperty({ example: 'Calle 10 # 20-30' }) addressLine!: string;
  @ApiProperty({ example: 'Medellín' }) city!: string;
  @ApiProperty({ example: 'Antioquia' }) region!: string;
  @ApiPropertyOptional({ example: '050021' }) postalCode?: string;
}

export class DeliveryResponseDto implements DeliveryResponse {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'uuid' }) transactionId!: string;
  @ApiProperty({ format: 'uuid' }) customerId!: string;
  @ApiProperty({ format: 'uuid' }) productId!: string;
  @ApiProperty({ example: 1 }) quantity!: number;
  @ApiProperty({ type: DeliveryAddressResponseDto }) address!: DeliveryAddressResponseDto;
  @ApiProperty({ enum: DeliveryStatus }) status!: DeliveryStatus;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
}
