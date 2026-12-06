export type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };

export const ok = <T>(value: T): Result<T, never> => ({ ok: true, value });

export const err = <E>(error: E): Result<never, E> => ({ ok: false, error });

export const map = <T, U, E>(result: Result<T, E>, fn: (value: T) => U): Result<U, E> =>
  result.ok ? ok(fn(result.value)) : result;

export const andThen = <T, U, E, F>(
  result: Result<T, E>,
  fn: (value: T) => Result<U, F>,
): Result<U, E | F> => (result.ok ? fn(result.value) : result);

type ValuesOf<R extends readonly Result<unknown, unknown>[]> = {
  -readonly [K in keyof R]: R[K] extends Result<infer T, unknown> ? T : never;
};

type ErrorItemOf<R extends readonly Result<unknown, unknown[]>[]> =
  R[number] extends Result<unknown, (infer E)[]> ? E : never;

/** Collects every value, or every error when at least one result failed. */
export function combine<const R extends readonly Result<unknown, unknown[]>[]>(
  results: R,
): Result<ValuesOf<R>, ErrorItemOf<R>[]>;
export function combine(
  results: readonly Result<unknown, unknown[]>[],
): Result<unknown[], unknown[]> {
  const values: unknown[] = [];
  const errors: unknown[] = [];
  for (const result of results) {
    if (result.ok) values.push(result.value);
    else errors.push(...result.error);
  }
  return errors.length > 0 ? err(errors) : ok(values);
}
