import type { PaymentGatewayError } from '@shared/domain-error';
import type { Money } from '@shared/domain/money.value-object';
import type { Result } from '@shared/result';
import type { TransactionStatus } from './transaction.entity';

export interface PaymentRequest {
  reference: string;
  amount: Money;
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

/** A presigned contract the customer must accept before paying. */
export interface AcceptanceContract {
  token: string;
  permalink: string;
}

export interface AcceptanceTokens {
  endUserPolicy: AcceptanceContract;
  personalDataAuthorization: AcceptanceContract;
}

export interface PaymentGatewayPort {
  getAcceptanceTokens(): Promise<Result<AcceptanceTokens, PaymentGatewayError>>;
  createPayment(request: PaymentRequest): Promise<Result<PaymentSnapshot, PaymentGatewayError>>;
  getPayment(externalId: string): Promise<Result<PaymentSnapshot, PaymentGatewayError>>;
  /**
   * Finds the payment created with our reference; null when the gateway has none. Recovers
   * transactions whose creation response was lost (timeout), so they have no external id.
   */
  findPaymentByReference(
    reference: string,
  ): Promise<Result<PaymentSnapshot | null, PaymentGatewayError>>;
}
