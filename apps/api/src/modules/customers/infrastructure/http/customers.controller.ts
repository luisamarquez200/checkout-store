import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiNotFoundResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { unwrapOrThrow } from '@/shared/infrastructure/http/to-http-exception';
import { GetCustomerUseCase } from '@/modules/customers/application/get-customer.use-case';
import type { Customer } from '@/modules/customers/domain/customer';
import { CustomerResponse } from './customer.response';

@ApiTags('customers')
@Controller('customers')
export class CustomersController {
  constructor(private readonly getCustomer: GetCustomerUseCase) {}

  @Get(':id')
  @ApiOkResponse({ type: CustomerResponse })
  @ApiNotFoundResponse()
  async findOne(@Param('id', ParseUUIDPipe) id: string): Promise<Customer> {
    return unwrapOrThrow(await this.getCustomer.execute(id));
  }
}
