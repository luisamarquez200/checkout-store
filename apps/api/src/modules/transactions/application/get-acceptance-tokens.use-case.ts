import type {
  AcceptanceTokens,
  PaymentGatewayPort,
} from '@modules/transactions/domain/payment-gateway.port';
import type { PaymentGatewayError } from '@shared/domain-error';
import type { Result } from '@shared/result';

/** The contracts the customer accepts before paying, presigned by the gateway. */
export class GetAcceptanceTokensUseCase {
  constructor(private readonly paymentGateway: PaymentGatewayPort) {}

  execute(): Promise<Result<AcceptanceTokens, PaymentGatewayError>> {
    return this.paymentGateway.getAcceptanceTokens();
  }
}
