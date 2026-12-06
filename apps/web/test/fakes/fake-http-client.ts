import type { z } from 'zod';
import { type HttpClient, HttpErrorKind, type HttpResult } from '@/shared/lib/http-client';
import { err, ok, type Result } from '@/shared/lib/result';
import type { HttpError } from '@/shared/lib/http-client';

export interface RecordedRequest {
  method: 'GET' | 'POST';
  path: string;
  body?: unknown;
  headers: Record<string, string>;
}

/** Answers with configured raw bodies and still validates them with the caller's schema. */
export class FakeHttpClient implements HttpClient {
  readonly requests: RecordedRequest[] = [];
  private answer: Result<unknown, HttpError> = ok(null);

  answerWith(answer: Result<unknown, HttpError>): this {
    this.answer = answer;
    return this;
  }

  get<T>(path: string, schema: z.ZodType<T>, headers: Record<string, string> = {}): HttpResult<T> {
    this.requests.push({ method: 'GET', path, headers });
    return Promise.resolve(this.respond(schema));
  }

  post<T>(
    path: string,
    body: unknown,
    schema: z.ZodType<T>,
    headers: Record<string, string> = {},
  ): HttpResult<T> {
    this.requests.push({ method: 'POST', path, body, headers });
    return Promise.resolve(this.respond(schema));
  }

  private respond<T>(schema: z.ZodType<T>): Result<T, HttpError> {
    if (!this.answer.ok) return this.answer;
    const parsed = schema.safeParse(this.answer.value);
    return parsed.success
      ? ok(parsed.data)
      : err({ kind: HttpErrorKind.INVALID_RESPONSE, messages: [] });
  }
}
