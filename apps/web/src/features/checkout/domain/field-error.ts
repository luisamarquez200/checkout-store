export const FieldError = {
  REQUIRED: 'REQUIRED',
  INVALID: 'INVALID',
  EXPIRED: 'EXPIRED',
  UNSUPPORTED_BRAND: 'UNSUPPORTED_BRAND',
} as const;
export type FieldError = (typeof FieldError)[keyof typeof FieldError];

/** Validation result of a form: one error code per invalid field, empty when valid. */
export type FieldErrors<TField extends string> = Partial<Record<TField, FieldError>>;

export const hasErrors = <TField extends string>(errors: FieldErrors<TField>): boolean =>
  Object.keys(errors).length > 0;

/** Keeps only the fields that failed: `[['cvc', 'INVALID'], ['number', undefined]]` → `{ cvc }`. */
export const compactErrors = <TField extends string>(
  entries: [TField, FieldError | undefined][],
): FieldErrors<TField> => {
  const errors: FieldErrors<TField> = {};
  for (const [field, error] of entries) if (error) errors[field] = error;
  return errors;
};
