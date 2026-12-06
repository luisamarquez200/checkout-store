import type {
  AcceptanceTokens,
  PaymentGatewayPort,
  PaymentRequest,
  PaymentSnapshot,
} from '@modules/transactions/domain/payment-gateway.port';
import { TransactionStatus } from '@modules/transactions/domain/transaction.entity';
import { type PaymentGatewayError, paymentGatewayError } from '@shared/domain-error';
import { err, ok, type Result } from '@shared/result';
import { EXTERNAL_ID } from '@test/builders/transaction.builder';

type GatewayAnswer = Result<PaymentSnapshot, PaymentGatewayError>;

export const pendingPayment: PaymentSnapshot = {
  externalId: EXTERNAL_ID,
  status: TransactionStatus.PENDING,
};

export const ACCEPTANCE_TOKENS: AcceptanceTokens = {
  endUserPolicy: { token: 'policy-token', permalink: 'https://gateway.test/policy.pdf' },
  personalDataAuthorization: {
    token: 'personal-data-token',
    permalink: 'https://gateway.test/personal-data.pdf',
  },
};

/** Records every charge and answers with whatever the test configured. */
export class FakePaymentGateway implements PaymentGatewayPort {
  readonly requests: PaymentRequest[] = [];
  private acceptanceAnswer: Result<AcceptanceTokens, PaymentGatewayError> = ok(ACCEPTANCE_TOKENS);
  private createAnswer: GatewayAnswer = ok(pendingPayment);
  private getAnswer: GatewayAnswer = ok(pendingPayment);

  answerCreateWith(answer: GatewayAnswer): this {
    this.createAnswer = answer;
    return this;
  }

  answerGetWith(answer: GatewayAnswer): this {
    this.getAnswer = answer;
    return this;
  }

  answerWithStatus(status: TransactionStatus, statusMessage?: string): this {
    const answer = ok({ externalId: EXTERNAL_ID, status, statusMessage });
    return this.answerCreateWith(answer).answerGetWith(answer);
  }

  failWith(kind: PaymentGatewayError['kind'], message = 'Gateway failure'): this {
    const answer = err(paymentGatewayError(kind, message));
    this.acceptanceAnswer = answer;
    return this.answerCreateWith(answer).answerGetWith(answer);
  }

  getAcceptanceTokens(): Promise<Result<AcceptanceTokens, PaymentGatewayError>> {
    return Promise.resolve(this.acceptanceAnswer);
  }

  createPayment(request: PaymentRequest): Promise<GatewayAnswer> {
    this.requests.push(request);
    return Promise.resolve(this.createAnswer);
  }

  getPayment(): Promise<GatewayAnswer> {
    return Promise.resolve(this.getAnswer);
  }
}
