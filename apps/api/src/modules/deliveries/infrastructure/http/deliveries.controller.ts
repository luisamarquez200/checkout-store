import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiNotFoundResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { unwrapOrThrow } from '@/shared/infrastructure/http/to-http-exception';
import { GetDeliveryUseCase } from '@/modules/deliveries/application/get-delivery.use-case';
import type { Delivery } from '@/modules/deliveries/domain/delivery';
import { DeliveryResponse } from './delivery.response';

@ApiTags('deliveries')
@Controller('deliveries')
export class DeliveriesController {
  constructor(private readonly getDelivery: GetDeliveryUseCase) {}

  @Get(':id')
  @ApiOkResponse({ type: DeliveryResponse })
  @ApiNotFoundResponse()
  async findOne(@Param('id', ParseUUIDPipe) id: string): Promise<Delivery> {
    return unwrapOrThrow(await this.getDelivery.execute(id));
  }
}
