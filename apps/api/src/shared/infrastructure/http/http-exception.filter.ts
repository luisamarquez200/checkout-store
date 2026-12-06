import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';
import { STATUS_CODES } from 'node:http';
import { z } from 'zod';

export interface ErrorBody {
  statusCode: number;
  error: string;
  message: string | string[];
}

const GENERIC_ERROR = 'Error';
const UNEXPECTED_ERROR_BODY: ErrorBody = {
  statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
  error: 'Internal Server Error',
  message: 'Unexpected error',
};

const responseMessageSchema = z.object({
  message: z.union([z.string(), z.array(z.string())]),
});

const logger = new Logger('HttpExceptionFilter');

const messageOf = (exception: HttpException): string | string[] => {
  const parsed = responseMessageSchema.safeParse(exception.getResponse());
  return parsed.success ? parsed.data.message : exception.message;
};

/** Every error leaves the API as `{ statusCode, error, message }`; unexpected ones say nothing more. */
export const toErrorBody = (exception: unknown): ErrorBody => {
  if (exception instanceof HttpException) {
    const statusCode = exception.getStatus();
    return {
      statusCode,
      error: STATUS_CODES[statusCode] ?? GENERIC_ERROR,
      message: messageOf(exception),
    };
  }
  logger.error({
    message: 'Unhandled exception',
    error: exception instanceof Error ? exception.name : 'UnknownError',
  });
  return UNEXPECTED_ERROR_BODY;
};

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const body = toErrorBody(exception);
    host.switchToHttp().getResponse<Response>().status(body.statusCode).json(body);
  }
}
