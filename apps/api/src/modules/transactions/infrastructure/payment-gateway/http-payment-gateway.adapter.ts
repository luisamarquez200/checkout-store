import { Logger } from '@nestjs/common';
import type { PaymentGatewayConfig } from '@config/app-config';
import type {
  AcceptanceTokens,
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
import {
  toAcceptanceTokens,
  toPaymentSearchResult,
  toPaymentSnapshot,
} from './gateway-payload.mapper';
import { buildIntegritySignature } from './integrity-signature';

type Fetch = typeof fetch;

const PAYMENT_METHOD_CARD = 'CARD';
const MERCHANT_PUBLIC_KEY_HEADER = 'x-merchant-public-key';

type GatewayResult<T> = Promise<Result<T, PaymentGatewayError>>;

interface GatewayCall<T> {
  operation: string;
  path: string;
  init: RequestInit;
  headers: Record<string, string>;
  parse: (body: unknown) => T | null;
}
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

  getAcceptanceTokens(): GatewayResult<AcceptanceTokens> {
    return this.call({
      operation: 'getAcceptanceTokens',
      path: '/merchants/info',
      init: { method: 'GET' },
      headers: { [MERCHANT_PUBLIC_KEY_HEADER]: this.config.publicKey },
      parse: toAcceptanceTokens,
    });
  }

  createPayment(request: PaymentRequest): GatewayResult<PaymentSnapshot> {
    const { amountInCents, currency } = request.amount;
    return this.callWithPrivateKey(
      'createPayment',
      '/transactions',
      {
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
      },
      toPaymentSnapshot,
    );
  }

  getPayment(externalId: string): GatewayResult<PaymentSnapshot> {
    return this.callWithPrivateKey(
      'getPayment',
      `/transactions/${encodeURIComponent(externalId)}`,
      { method: 'GET' },
      toPaymentSnapshot,
    );
  }

  async findPaymentByReference(reference: string): GatewayResult<PaymentSnapshot | null> {
    const search = await this.callWithPrivateKey(
      'findPaymentByReference',
      `/transactions?reference=${encodeURIComponent(reference)}`,
      { method: 'GET' },
      toPaymentSearchResult,
    );
    return search.ok ? ok(search.value.payment) : search;
  }

  private callWithPrivateKey<T>(
    operation: string,
    path: string,
    init: RequestInit,
    parse: (body: unknown) => T | null,
  ): GatewayResult<T> {
    return this.call({
      operation,
      path,
      init,
      headers: {
        Authorization: `Bearer ${this.config.privateKey}`,
        'Content-Type': 'application/json',
      },
      parse,
    });
  }

  private async call<T>({
    operation,
    path,
    init,
    headers,
    parse,
  }: GatewayCall<T>): GatewayResult<T> {
    let response: Response;
    try {
      response = await this.fetchFn(`${this.config.baseUrl}${path}`, {
        ...init,
        headers,
        signal: AbortSignal.timeout(this.config.timeoutMs),
      });
    } catch (error: unknown) {
      const cause = error instanceof Error ? error.name : 'Unknown';
      return this.fail(operation, PaymentGatewayErrorKind.UNAVAILABLE, cause);
    }

    if (!response.ok) {
      return this.fail(operation, kindForStatus(response.status), `HTTP ${response.status}`);
    }

    const payload = parse(await readJson(response));
    if (!payload) return this.fail(operation, PaymentGatewayErrorKind.UNAVAILABLE, 'Bad body');
    return ok(payload);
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
