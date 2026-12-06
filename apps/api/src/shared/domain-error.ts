export const ErrorCode = {
  INVALID_INPUT: 'INVALID_INPUT',
  NOT_FOUND: 'NOT_FOUND',
  OUT_OF_STOCK: 'OUT_OF_STOCK',
  INVALID_STATE: 'INVALID_STATE',
  PAYMENT_GATEWAY_ERROR: 'PAYMENT_GATEWAY_ERROR',
  INFRASTRUCTURE_ERROR: 'INFRASTRUCTURE_ERROR',
} as const;

export const PaymentGatewayErrorKind = {
  REJECTED: 'REJECTED',
  UNAVAILABLE: 'UNAVAILABLE',
} as const;
export type PaymentGatewayErrorKind =
  (typeof PaymentGatewayErrorKind)[keyof typeof PaymentGatewayErrorKind];

export interface InvalidInputError {
  type: typeof ErrorCode.INVALID_INPUT;
  message: string;
  details: string[];
}

export interface NotFoundError {
  type: typeof ErrorCode.NOT_FOUND;
  message: string;
}

export interface OutOfStockError {
  type: typeof ErrorCode.OUT_OF_STOCK;
  message: string;
}

export interface InvalidStateError {
  type: typeof ErrorCode.INVALID_STATE;
  message: string;
}

export interface PaymentGatewayError {
  type: typeof ErrorCode.PAYMENT_GATEWAY_ERROR;
  kind: PaymentGatewayErrorKind;
  message: string;
}

export interface InfrastructureError {
  type: typeof ErrorCode.INFRASTRUCTURE_ERROR;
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
  type: ErrorCode.INVALID_INPUT,
  message: 'Invalid input',
  details,
});

export const notFound = (resource: string, id: string): NotFoundError => ({
  type: ErrorCode.NOT_FOUND,
  message: `${resource} ${id} not found`,
});

export const outOfStock = (productId: string): OutOfStockError => ({
  type: ErrorCode.OUT_OF_STOCK,
  message: `Product ${productId} does not have enough stock`,
});

export const invalidState = (message: string): InvalidStateError => ({
  type: ErrorCode.INVALID_STATE,
  message,
});

export const paymentGatewayError = (
  kind: PaymentGatewayErrorKind,
  message: string,
): PaymentGatewayError => ({ type: ErrorCode.PAYMENT_GATEWAY_ERROR, kind, message });

export const infrastructureError = (message: string): InfrastructureError => ({
  type: ErrorCode.INFRASTRUCTURE_ERROR,
  message,
});
