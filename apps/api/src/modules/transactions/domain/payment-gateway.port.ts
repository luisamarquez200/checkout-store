import type { PaymentGatewayError } from '../../../shared/domain-error';
import type { Result } from '../../../shared/result';
import type { TransactionStatus } from './transaction';

export interface PaymentRequest {
  reference: string;
  amountInCents: number;
  currency: 'COP';
  customerEmail: string;
  cardToken: string;
  installments: number;
  acceptanceToken: string;
  personalDataAuthToken: string;
}

export interface PaymentSnapshot {
  externalId: string;
  status: TransactionStatus;
  statusMessage?: string;
}

export interface PaymentGatewayPort {
  createPayment(request: PaymentRequest): Promise<Result<PaymentSnapshot, PaymentGatewayError>>;
  getPayment(externalId: string): Promise<Result<PaymentSnapshot, PaymentGatewayError>>;
}
