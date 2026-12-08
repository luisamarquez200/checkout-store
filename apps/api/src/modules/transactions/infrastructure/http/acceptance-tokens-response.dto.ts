import { ApiProperty } from '@nestjs/swagger';

export interface AcceptanceContractResponse {
  token: string;
  permalink: string;
}

export interface AcceptanceTokensResponse {
  endUserPolicy: AcceptanceContractResponse;
  personalDataAuthorization: AcceptanceContractResponse;
}

// Swagger schemas of the responses above; never instantiated, hence the `!`.
export class AcceptanceContractResponseDto implements AcceptanceContractResponse {
  @ApiProperty({ description: 'Presigned token sent back when creating the transaction' })
  token!: string;
  @ApiProperty({ description: 'Document the customer must read and accept', format: 'uri' })
  permalink!: string;
}

export class AcceptanceTokensResponseDto implements AcceptanceTokensResponse {
  @ApiProperty({ type: AcceptanceContractResponseDto })
  endUserPolicy!: AcceptanceContractResponseDto;
  @ApiProperty({ type: AcceptanceContractResponseDto })
  personalDataAuthorization!: AcceptanceContractResponseDto;
}
