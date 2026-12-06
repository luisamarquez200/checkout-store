import { Logger } from '@nestjs/common';
import type { PaymentGatewayConfig } from '../../../../config/app-config';
import {
  type PaymentGatewayError,
  type PaymentGatewayErrorKind,
  paymentGatewayError,
} from '../../../../shared/domain-error';
import { err, ok, type Result } from '../../../../shared/result';
import type {
  PaymentGatewayPort,
  PaymentRequest,
  PaymentSnapshot,
} from '../../domain/payment-gateway.port';
import { toStatusMessage, toTransactionStatus } from './gateway-status';
import { buildIntegritySignature } from './integrity-signature';

type Fetch = typeof fetch;

const SAFE_MESSAGES: Record<PaymentGatewayErrorKind, string> = {
  REJECTED: 'The payment gateway rejected the payment request',
  UNAVAILABLE: 'The payment gateway is not available',
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

/**
 * Card payments through the gateway REST API (sandbox in non-production environments).
 * Provider errors are logged by status only and never forwarded to API clients.
 */
export class HttpPaymentGateway implements PaymentGatewayPort {
  private readonly logger = new Logger('PaymentGateway');

  constructor(
    private readonly config: PaymentGatewayConfig,
    private readonly fetchFn: Fetch = fetch,
  ) {}

  createPayment(request: PaymentRequest): Promise<Result<PaymentSnapshot, PaymentGatewayError>> {
    return this.call('createPayment', '/transactions', {
      method: 'POST',
      body: JSON.stringify({
        reference: request.reference,
        amount_in_cents: request.amountInCents,
        currency: request.currency,
        signature: buildIntegritySignature(
          request.reference,
          request.amountInCents,
          request.currency,
          this.config.integritySecret,
        ),
        customer_email: request.customerEmail,
        acceptance_token: request.acceptanceToken,
        accept_personal_auth: request.personalDataAuthToken,
        payment_method: {
          type: 'CARD',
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
    } catch (error) {
      return this.fail(operation, 'UNAVAILABLE', error instanceof Error ? error.name : 'Unknown');
    }

    if (!response.ok) {
      const kind = response.status >= 500 || response.status === 429 ? 'UNAVAILABLE' : 'REJECTED';
      return this.fail(operation, kind, `HTTP ${response.status}`);
    }

    const snapshot = this.toSnapshot(await response.json().catch(() => null));
    return snapshot ? ok(snapshot) : this.fail(operation, 'UNAVAILABLE', 'Unexpected body');
  }

  private toSnapshot(body: unknown): PaymentSnapshot | null {
    const data = isRecord(body) ? body.data : undefined;
    if (!isRecord(data) || typeof data.id !== 'string' || data.id === '') return null;
    return {
      externalId: data.id,
      status: toTransactionStatus(data.status),
      statusMessage: toStatusMessage(data.status_message),
    };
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
