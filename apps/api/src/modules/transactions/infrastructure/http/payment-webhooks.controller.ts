import { Body, Controller, HttpCode, HttpStatus, Inject, Logger, Post } from '@nestjs/common';
import { ApiBadRequestResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { ProcessPaymentEventUseCase } from '@modules/transactions/application/process-payment-event.use-case';
import {
  type PaymentEventVerifierAdapter,
  VerifiedEventKind,
} from '@modules/transactions/infrastructure/payment-gateway/payment-event-verifier.adapter';
import { PAYMENT_EVENT_VERIFIER } from '@modules/transactions/transactions.tokens';
import { ErrorCode } from '@shared/domain-error';
import { toHttpException } from '@shared/infrastructure/http/to-http-exception';

interface Acknowledgement {
  received: true;
}

const ACKNOWLEDGEMENT: Acknowledgement = { received: true };

/**
 * Answers 200 to every event that was verified, even if it does not apply (unknown reference),
 * because retrying would not change the outcome. Only infrastructure failures ask for a retry.
 */
@ApiTags('webhooks')
@Controller('webhooks')
export class PaymentWebhooksController {
  private readonly logger = new Logger('PaymentWebhooks');

  constructor(
    @Inject(PAYMENT_EVENT_VERIFIER) private readonly verifier: PaymentEventVerifierAdapter,
    private readonly processPaymentEvent: ProcessPaymentEventUseCase,
  ) {}

  @Post('payments')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ description: 'Event received' })
  @ApiBadRequestResponse({ description: 'Malformed event or invalid checksum' })
  async receive(@Body() body: unknown): Promise<Acknowledgement> {
    const verified = this.verifier.verify(body);
    if (!verified.ok) {
      this.logger.warn({ message: 'Rejected payment event', reason: verified.error.details });
      throw toHttpException(verified.error);
    }
    if (verified.value.kind === VerifiedEventKind.IGNORED) return ACKNOWLEDGEMENT;

    const processed = await this.processPaymentEvent.execute(verified.value.event);
    if (processed.ok) return ACKNOWLEDGEMENT;
    if (processed.error.type === ErrorCode.INFRASTRUCTURE_ERROR) {
      throw toHttpException(processed.error);
    }
    this.logger.warn({ message: 'Payment event not applied', reason: processed.error.type });
    return ACKNOWLEDGEMENT;
  }
}
