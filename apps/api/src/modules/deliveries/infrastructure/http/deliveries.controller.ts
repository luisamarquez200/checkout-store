import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiNotFoundResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { GetDeliveryUseCase } from '@modules/deliveries/application/get-delivery.use-case';
import { unwrapOrThrow } from '@shared/infrastructure/http/to-http-exception';
import { type DeliveryResponse, DeliveryResponseDto } from './delivery-response.dto';
import { toDeliveryResponse } from './delivery-response.mapper';

@ApiTags('deliveries')
@Controller('deliveries')
export class DeliveriesController {
  constructor(private readonly getDelivery: GetDeliveryUseCase) {}

  @Get(':id')
  @ApiOkResponse({ type: DeliveryResponseDto })
  @ApiNotFoundResponse()
  async findOne(@Param('id', ParseUUIDPipe) id: string): Promise<DeliveryResponse> {
    return toDeliveryResponse(unwrapOrThrow(await this.getDelivery.execute(id)));
  }
}
