import { ApiProperty } from '@nestjs/swagger';

// Response schema only: instances are object literals built by the mapper, hence the `!`.
export class CustomerResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ example: 'Ana Gómez' }) fullName!: string;
  @ApiProperty({ example: 'ana@example.com' }) email!: string;
  @ApiProperty({ example: '3001234567' }) phone!: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
}
