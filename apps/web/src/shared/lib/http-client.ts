import type { z } from 'zod';
import { z as zod } from 'zod';
import { err, ok, type Result } from './result';

export const HttpErrorKind = {
  NETWORK: 'NETWORK',
  TIMEOUT: 'TIMEOUT',
  HTTP: 'HTTP',
  INVALID_RESPONSE: 'INVALID_RESPONSE',
} as const;
export type HttpErrorKind = (typeof HttpErrorKind)[keyof typeof HttpErrorKind];

export interface HttpError {
  kind: HttpErrorKind;
  status?: number;
  /** Message sent by the server, when it sent one in the expected error shape. */
  messages: string[];
}

export type HttpResult<T> = Promise<Result<T, HttpError>>;

export interface HttpClient {
  get<T>(path: string, schema: z.ZodType<T>, headers?: Record<string, string>): HttpResult<T>;
  post<T>(
    path: string,
    body: unknown,
    schema: z.ZodType<T>,
    headers?: Record<string, string>,
  ): HttpResult<T>;
}

export interface HttpClientOptions {
  baseUrl: string;
  timeoutMs: number;
  defaultHeaders?: () => Record<string, string>;
  fetchFn?: typeof fetch;
}

const TIMEOUT_ERROR = 'TimeoutError';

const errorBodySchema = zod.object({
  message: zod.union([zod.string(), zod.array(zod.string())]),
});

const readJson = async (response: Response): Promise<unknown> => {
  try {
    return await response.json();
  } catch {
    return null;
  }
};

const messagesOf = (body: unknown): string[] => {
  const parsed = errorBodySchema.safeParse(body);
  if (!parsed.success) return [];
  return Array.isArray(parsed.data.message) ? parsed.data.message : [parsed.data.message];
};

const failure = (kind: HttpErrorKind, status?: number, messages: string[] = []) =>
  err<HttpError>({ kind, status, messages });

/** fetch with a timeout, typed errors and a validated body: callers never see `any`. */
export const createHttpClient = ({
  baseUrl,
  timeoutMs,
  defaultHeaders = () => ({}),
  fetchFn = (...args) => fetch(...args),
}: HttpClientOptions): HttpClient => {
  const request = async <T>(
    path: string,
    init: RequestInit,
    schema: z.ZodType<T>,
    headers: Record<string, string>,
  ): HttpResult<T> => {
    let response: Response;
    try {
      response = await fetchFn(`${baseUrl}${path}`, {
        ...init,
        headers: { Accept: 'application/json', ...defaultHeaders(), ...headers },
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (error: unknown) {
      const timedOut = error instanceof Error && error.name === TIMEOUT_ERROR;
      return failure(timedOut ? HttpErrorKind.TIMEOUT : HttpErrorKind.NETWORK);
    }

    const body = await readJson(response);
    if (!response.ok) return failure(HttpErrorKind.HTTP, response.status, messagesOf(body));

    const parsed = schema.safeParse(body);
    return parsed.success
      ? ok(parsed.data)
      : failure(HttpErrorKind.INVALID_RESPONSE, response.status);
  };

  return {
    get: (path, schema, headers = {}) => request(path, { method: 'GET' }, schema, headers),
    post: (path, body, schema, headers = {}) =>
      request(path, { method: 'POST', body: JSON.stringify(body) }, schema, {
        'Content-Type': 'application/json',
        ...headers,
      }),
  };
};
