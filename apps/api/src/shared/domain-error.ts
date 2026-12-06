export interface InvalidInputError {
  type: 'INVALID_INPUT';
  message: string;
  details: string[];
}

export interface NotFoundError {
  type: 'NOT_FOUND';
  message: string;
}

export interface OutOfStockError {
  type: 'OUT_OF_STOCK';
  message: string;
}

export interface InvalidStateError {
  type: 'INVALID_STATE';
  message: string;
}

export type PaymentGatewayErrorKind = 'REJECTED' | 'UNAVAILABLE';

export interface PaymentGatewayError {
  type: 'PAYMENT_GATEWAY_ERROR';
  kind: PaymentGatewayErrorKind;
  message: string;
}

export interface InfrastructureError {
  type: 'INFRASTRUCTURE_ERROR';
  message: string;
}

export type DomainError =
  | InvalidInputError
  | NotFoundError
  | OutOfStockError
  | InvalidStateError
  | PaymentGatewayError
  | InfrastructureError;

export const invalidInput = (details: string[]): InvalidInputError => ({
  type: 'INVALID_INPUT',
  message: 'Invalid input',
  details,
});

export const notFound = (resource: string, id: string): NotFoundError => ({
  type: 'NOT_FOUND',
  message: `${resource} ${id} not found`,
});

export const outOfStock = (productId: string): OutOfStockError => ({
  type: 'OUT_OF_STOCK',
  message: `Product ${productId} does not have enough stock`,
});

export const invalidState = (message: string): InvalidStateError => ({
  type: 'INVALID_STATE',
  message,
});

export const paymentGatewayError = (
  kind: PaymentGatewayErrorKind,
  message: string,
): PaymentGatewayError => ({ type: 'PAYMENT_GATEWAY_ERROR', kind, message });

export const infrastructureError = (message: string): InfrastructureError => ({
  type: 'INFRASTRUCTURE_ERROR',
  message,
});
