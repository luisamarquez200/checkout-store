import { HttpException, HttpStatus } from '@nestjs/common';
import { type DomainError, ErrorCode } from '@shared/domain-error';
import type { Result } from '@shared/result';

const UNEXPECTED_ERROR_MESSAGE = 'Unexpected error';

interface HttpErrorShape {
  status: HttpStatus;
  message: string | string[];
}

const assertNever = (value: never): never => {
  throw new Error(`Unhandled error: ${JSON.stringify(value)}`);
};

const toHttpErrorShape = (error: DomainError): HttpErrorShape => {
  switch (error.type) {
    case ErrorCode.INVALID_INPUT:
      return { status: HttpStatus.BAD_REQUEST, message: error.details };
    case ErrorCode.NOT_FOUND:
      return { status: HttpStatus.NOT_FOUND, message: error.message };
    case ErrorCode.OUT_OF_STOCK:
    case ErrorCode.INVALID_STATE:
      return { status: HttpStatus.CONFLICT, message: error.message };
    case ErrorCode.PAYMENT_GATEWAY_ERROR:
      return { status: HttpStatus.BAD_GATEWAY, message: error.message };
    case ErrorCode.INFRASTRUCTURE_ERROR:
      return { status: HttpStatus.INTERNAL_SERVER_ERROR, message: UNEXPECTED_ERROR_MESSAGE };
    default:
      return assertNever(error);
  }
};

export const toHttpException = (error: DomainError): HttpException => {
  const { status, message } = toHttpErrorShape(error);
  return new HttpException({ code: error.type, message }, status);
};

/** Controllers end the railway here: a success becomes the response body, a failure an HTTP error. */
export const unwrapOrThrow = <T>(result: Result<T, DomainError>): T => {
  if (!result.ok) throw toHttpException(result.error);
  return result.value;
};
