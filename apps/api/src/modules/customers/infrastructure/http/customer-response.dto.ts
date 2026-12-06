import { ApiProperty } from '@nestjs/swagger';

export interface CustomerResponse {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  createdAt: string;
}

// Swagger schema of CustomerResponse; never instantiated, hence the `!`.
export class CustomerResponseDto implements CustomerResponse {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ example: 'Ana Gómez' }) fullName!: string;
  @ApiProperty({ example: 'ana@example.com' }) email!: string;
  @ApiProperty({ example: '3001234567' }) phone!: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
}
