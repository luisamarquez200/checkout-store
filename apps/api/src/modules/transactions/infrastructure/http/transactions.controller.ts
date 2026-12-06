import { Body, Controller, Get, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
  ApiTooManyRequestsResponse,
} from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { unwrapOrThrow } from '@shared/infrastructure/http/to-http-exception';
import { CreateTransactionUseCase } from '@modules/transactions/application/create-transaction.use-case';
import { GetTransactionStatusUseCase } from '@modules/transactions/application/get-transaction-status.use-case';
import { CreateTransactionDto } from './create-transaction.dto';
import { type TransactionResponse, TransactionResponseDto } from './transaction-response.dto';
import { toTransactionResponse } from './transaction-response.mapper';

export const CREATE_TRANSACTION_LIMIT = { limit: 10, ttl: 60_000 };

@ApiTags('transactions')
@Controller('transactions')
export class TransactionsController {
  constructor(
    private readonly createTransaction: CreateTransactionUseCase,
    private readonly getTransactionStatus: GetTransactionStatusUseCase,
  ) {}

  @Post()
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: CREATE_TRANSACTION_LIMIT })
  @ApiCreatedResponse({ type: TransactionResponseDto })
  @ApiBadRequestResponse()
  @ApiNotFoundResponse()
  @ApiConflictResponse({ description: 'Not enough stock' })
  @ApiTooManyRequestsResponse()
  async create(@Body() dto: CreateTransactionDto): Promise<TransactionResponse> {
    return toTransactionResponse(unwrapOrThrow(await this.createTransaction.execute(dto)));
  }

  @Get(':id')
  @ApiOkResponse({
    type: TransactionResponseDto,
    description: 'Asks the payment gateway for updates while the transaction is PENDING',
  })
  @ApiNotFoundResponse()
  async findOne(@Param('id', ParseUUIDPipe) id: string): Promise<TransactionResponse> {
    return toTransactionResponse(unwrapOrThrow(await this.getTransactionStatus.execute(id)));
  }
}
