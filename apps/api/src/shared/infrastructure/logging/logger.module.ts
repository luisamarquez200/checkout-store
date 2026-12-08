import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { DynamicModule } from '@nestjs/common';
import { LoggerModule } from 'nestjs-pino';
import type { LogLevel } from '@config/app-config';

export const CORRELATION_ID_HEADER = 'x-correlation-id';
const CORRELATION_ID_PATTERN = /^[A-Za-z0-9-]{1,64}$/;
const FIRST_CLIENT_ERROR_STATUS = 400;
const FIRST_SERVER_ERROR_STATUS = 500;

/** Headers and bodies may carry tokens or personal data: they never reach the logs. */
export const REDACTED_PATHS = [
  'req.headers.authorization',
  'req.headers.cookie',
  'req.headers["x-event-checksum"]',
  'req.body',
  'res.headers["set-cookie"]',
];

/** Reuses a well-formed incoming correlation id, so a request can be traced across services. */
export const correlationIdFrom = (
  header: string | string[] | undefined,
  generate: () => string = randomUUID,
): string =>
  typeof header === 'string' && CORRELATION_ID_PATTERN.test(header) ? header : generate();

export const logLevelFor = (statusCode: number, error?: Error): 'error' | 'warn' | 'info' => {
  if (error || statusCode >= FIRST_SERVER_ERROR_STATUS) return 'error';
  if (statusCode >= FIRST_CLIENT_ERROR_STATUS) return 'warn';
  return 'info';
};

const assignCorrelationId = (req: IncomingMessage, res: ServerResponse): string => {
  const correlationId = correlationIdFrom(req.headers[CORRELATION_ID_HEADER]);
  res.setHeader(CORRELATION_ID_HEADER, correlationId);
  return correlationId;
};

export const createLoggerModule = (level: LogLevel): DynamicModule =>
  LoggerModule.forRoot({
    pinoHttp: {
      level,
      genReqId: assignCorrelationId,
      customProps: (req) => ({ correlationId: req.id }),
      redact: { paths: REDACTED_PATHS, censor: '[REDACTED]' },
      customLogLevel: (_req, res, error) => logLevelFor(res.statusCode, error),
    },
  });
