import { HttpException, HttpStatus } from '@nestjs/common';
import type { DomainError } from '@/shared/domain-error';
import type { Result } from '@/shared/result';

const STATUS_BY_ERROR: Record<DomainError['type'], HttpStatus> = {
  INVALID_INPUT: HttpStatus.BAD_REQUEST,
  NOT_FOUND: HttpStatus.NOT_FOUND,
  OUT_OF_STOCK: HttpStatus.CONFLICT,
  INVALID_STATE: HttpStatus.CONFLICT,
  PAYMENT_GATEWAY_ERROR: HttpStatus.BAD_GATEWAY,
  INFRASTRUCTURE_ERROR: HttpStatus.INTERNAL_SERVER_ERROR,
};

const messageOf = (error: DomainError): string | string[] => {
  if (error.type === 'INVALID_INPUT') return error.details;
  if (error.type === 'INFRASTRUCTURE_ERROR') return 'Unexpected error';
  return error.message;
};

export const toHttpException = (error: DomainError): HttpException => {
  const message = messageOf(error);
  return new HttpException({ code: error.type, message }, STATUS_BY_ERROR[error.type]);
};

/** Controllers end the railway here: a success becomes the response body, a failure an HTTP error. */
export const unwrapOrThrow = <T>(result: Result<T, DomainError>): T => {
  if (!result.ok) throw toHttpException(result.error);
  return result.value;
};
