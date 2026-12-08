import { Controller, Get, Header } from '@nestjs/common';
import { ApiBadGatewayResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { GetAcceptanceTokensUseCase } from '@modules/transactions/application/get-acceptance-tokens.use-case';
import { unwrapOrThrow } from '@shared/infrastructure/http/to-http-exception';
import {
  type AcceptanceTokensResponse,
  AcceptanceTokensResponseDto,
} from './acceptance-tokens-response.dto';
import { toAcceptanceTokensResponse } from './acceptance-tokens-response.mapper';

/**
 * The browser cannot call the gateway merchant endpoint (its CORS policy rejects the public key
 * header), so the API relays the presigned contracts. Only the public key is involved.
 */
@ApiTags('payments')
@Controller('payments')
export class PaymentsController {
  constructor(private readonly getAcceptanceTokens: GetAcceptanceTokensUseCase) {}

  @Get('acceptance-tokens')
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: AcceptanceTokensResponseDto })
  @ApiBadGatewayResponse({ description: 'The payment gateway is not available' })
  async acceptanceTokens(): Promise<AcceptanceTokensResponse> {
    return toAcceptanceTokensResponse(unwrapOrThrow(await this.getAcceptanceTokens.execute()));
  }
}
