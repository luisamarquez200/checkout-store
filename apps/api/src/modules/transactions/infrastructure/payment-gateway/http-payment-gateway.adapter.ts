import { Logger } from '@nestjs/common';
import type { PaymentGatewayConfig } from '@config/app-config';
import type {
  PaymentGatewayPort,
  PaymentRequest,
  PaymentSnapshot,
} from '@modules/transactions/domain/payment-gateway.port';
import {
  type PaymentGatewayError,
  PaymentGatewayErrorKind,
  paymentGatewayError,
} from '@shared/domain-error';
import { err, ok, type Result } from '@shared/result';
import { toPaymentSnapshot } from './gateway-payload.mapper';
import { buildIntegritySignature } from './integrity-signature';

type Fetch = typeof fetch;

const PAYMENT_METHOD_CARD = 'CARD';
const TOO_MANY_REQUESTS = 429;
const FIRST_SERVER_ERROR = 500;

const SAFE_MESSAGES: Record<PaymentGatewayErrorKind, string> = {
  REJECTED: 'The payment gateway rejected the payment request',
  UNAVAILABLE: 'The payment gateway is not available',
};

const kindForStatus = (status: number): PaymentGatewayErrorKind =>
  status >= FIRST_SERVER_ERROR || status === TOO_MANY_REQUESTS
    ? PaymentGatewayErrorKind.UNAVAILABLE
    : PaymentGatewayErrorKind.REJECTED;

const readJson = async (response: Response): Promise<unknown> => {
  try {
    return await response.json();
  } catch {
    return null;
  }
};

/**
 * Card payments through the gateway REST API (sandbox outside production).
 * Provider errors are logged by status only and never forwarded to API clients.
 */
export class HttpPaymentGatewayAdapter implements PaymentGatewayPort {
  private readonly logger = new Logger('PaymentGateway');

  constructor(
    private readonly config: PaymentGatewayConfig,
    private readonly fetchFn: Fetch = fetch,
  ) {}

  createPayment(request: PaymentRequest): Promise<Result<PaymentSnapshot, PaymentGatewayError>> {
    const { amountInCents, currency } = request.amount;
    return this.call('createPayment', '/transactions', {
      method: 'POST',
      body: JSON.stringify({
        reference: request.reference,
        amount_in_cents: amountInCents,
        currency,
        signature: buildIntegritySignature(
          request.reference,
          amountInCents,
          currency,
          this.config.integritySecret,
        ),
        customer_email: request.customerEmail,
        acceptance_token: request.acceptanceToken,
        accept_personal_auth: request.personalDataAuthToken,
        payment_method: {
          type: PAYMENT_METHOD_CARD,
          token: request.cardToken,
          installments: request.installments,
        },
      }),
    });
  }

  getPayment(externalId: string): Promise<Result<PaymentSnapshot, PaymentGatewayError>> {
    return this.call('getPayment', `/transactions/${encodeURIComponent(externalId)}`, {
      method: 'GET',
    });
  }

  private async call(
    operation: string,
    path: string,
    init: RequestInit,
  ): Promise<Result<PaymentSnapshot, PaymentGatewayError>> {
    let response: Response;
    try {
      response = await this.fetchFn(`${this.config.baseUrl}${path}`, {
        ...init,
        headers: {
          Authorization: `Bearer ${this.config.privateKey}`,
          'Content-Type': 'application/json',
        },
        signal: AbortSignal.timeout(this.config.timeoutMs),
      });
    } catch (error: unknown) {
      const cause = error instanceof Error ? error.name : 'Unknown';
      return this.fail(operation, PaymentGatewayErrorKind.UNAVAILABLE, cause);
    }

    if (!response.ok) {
      return this.fail(operation, kindForStatus(response.status), `HTTP ${response.status}`);
    }

    const snapshot = toPaymentSnapshot(await readJson(response));
    if (!snapshot) return this.fail(operation, PaymentGatewayErrorKind.UNAVAILABLE, 'Bad body');
    return ok(snapshot);
  }

  private fail(
    operation: string,
    kind: PaymentGatewayErrorKind,
    cause: string,
  ): Result<never, PaymentGatewayError> {
    this.logger.warn({ operation, kind, cause });
    return err(paymentGatewayError(kind, SAFE_MESSAGES[kind]));
  }
}
