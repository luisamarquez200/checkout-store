import type { InvalidInputError } from './domain-error';
import { err, ok, type Result } from './result';

export type FieldValidation<T> = Result<T, string[]>;

interface Range {
  min: number;
  max: number;
}

export const validateText = (
  field: string,
  value: unknown,
  { min, max }: Range,
): FieldValidation<string> => {
  if (typeof value !== 'string') return err([`${field} is required`]);
  const trimmed = value.trim();
  if (trimmed.length < min || trimmed.length > max) {
    return err([`${field} must have between ${min} and ${max} characters`]);
  }
  return ok(trimmed);
};

export const validatePattern = (
  field: string,
  value: unknown,
  pattern: RegExp,
): FieldValidation<string> => {
  if (typeof value !== 'string' || !pattern.test(value.trim())) {
    return err([`${field} has an invalid format`]);
  }
  return ok(value.trim());
};

export const validateIntegerInRange = (
  field: string,
  value: unknown,
  { min, max }: Range,
): FieldValidation<number> => {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) {
    return err([`${field} must be an integer between ${min} and ${max}`]);
  }
  return ok(value);
};

export const validateOneOf = <T extends string>(
  field: string,
  value: unknown,
  allowed: readonly T[],
): FieldValidation<T> => {
  const match = allowed.find((candidate) => candidate === value);
  return match ? ok(match) : err([`${field} must be one of ${allowed.join(', ')}`]);
};

export const toFieldValidation = <T>(result: Result<T, InvalidInputError>): FieldValidation<T> =>
  result.ok ? result : err(result.error.details);
