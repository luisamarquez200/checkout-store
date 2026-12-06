import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { DeliveryStatus } from '@modules/deliveries/domain/delivery.entity';

// Response schemas only: instances are object literals built by the mappers, hence the `!`.
export class DeliveryAddressResponseDto {
  @ApiProperty({ example: 'Calle 10 # 20-30' }) addressLine!: string;
  @ApiProperty({ example: 'Medellín' }) city!: string;
  @ApiProperty({ example: 'Antioquia' }) region!: string;
  @ApiPropertyOptional({ example: '050021' }) postalCode?: string;
}

export class DeliveryResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'uuid' }) transactionId!: string;
  @ApiProperty({ format: 'uuid' }) customerId!: string;
  @ApiProperty({ format: 'uuid' }) productId!: string;
  @ApiProperty({ example: 1 }) quantity!: number;
  @ApiProperty({ type: DeliveryAddressResponseDto }) address!: DeliveryAddressResponseDto;
  @ApiProperty({ enum: DeliveryStatus }) status!: DeliveryStatus;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
}
