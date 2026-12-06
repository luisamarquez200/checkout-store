import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiNotFoundResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { GetCustomerUseCase } from '@modules/customers/application/get-customer.use-case';
import { unwrapOrThrow } from '@shared/infrastructure/http/to-http-exception';
import { CustomerResponseDto } from './customer-response.dto';
import { toCustomerResponse } from './customer-response.mapper';

@ApiTags('customers')
@Controller('customers')
export class CustomersController {
  constructor(private readonly getCustomer: GetCustomerUseCase) {}

  @Get(':id')
  @ApiOkResponse({ type: CustomerResponseDto })
  @ApiNotFoundResponse()
  async findOne(@Param('id', ParseUUIDPipe) id: string): Promise<CustomerResponseDto> {
    return toCustomerResponse(unwrapOrThrow(await this.getCustomer.execute(id)));
  }
}
