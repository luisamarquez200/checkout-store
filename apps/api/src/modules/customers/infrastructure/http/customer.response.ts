import { ApiProperty } from '@nestjs/swagger';
import type { Customer } from '@/modules/customers/domain/customer';

export class CustomerResponse implements Customer {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ example: 'Ana Gómez' }) fullName!: string;
  @ApiProperty({ example: 'ana@example.com' }) email!: string;
  @ApiProperty({ example: '3001234567' }) phone!: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
}
