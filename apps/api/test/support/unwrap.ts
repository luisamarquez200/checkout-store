import type { Result } from '@shared/result';

/** Test-only shortcut: builders start from valid data, so a failure means a broken test setup. */
export const unwrap = <T, E>(result: Result<T, E>): T => {
  if (!result.ok) throw new Error(`Expected ok, got ${JSON.stringify(result.error)}`);
  return result.value;
};
