import { useState } from 'react';
import { fieldErrorMessage } from '@/features/checkout/constants';
import type { CardField } from '@/features/checkout/domain/card-validation';
import type { DeliveryField } from '@/features/checkout/domain/delivery-validation';
import { type FieldErrors, hasErrors } from '@/features/checkout/domain/field-error';

type FormField = CardField | DeliveryField;
export type FieldMessages<TField extends string> = Partial<Record<TField, string>>;

export interface FormFields<TField extends FormField> {
  values: Record<TField, string>;
  /** Messages only for fields the shopper already left, or all of them after submitting. */
  errors: FieldMessages<TField>;
  isValid: boolean;
  setValue: (field: TField, value: string) => void;
  touch: (field: TField) => void;
  revealErrors: () => void;
}

export function useFormFields<TField extends FormField>(
  fields: readonly TField[],
  initialValues: Record<TField, string>,
  validate: (values: Record<TField, string>) => FieldErrors<TField>,
): FormFields<TField> {
  const [values, setValues] = useState(initialValues);
  const [touched, setTouched] = useState<ReadonlySet<TField>>(new Set());
  const [revealed, setRevealed] = useState(false);

  const fieldErrors = validate(values);
  const isVisible = (field: TField) => revealed || touched.has(field);
  const errors: FieldMessages<TField> = {};
  for (const field of fields) {
    const error = fieldErrors[field];
    if (error && isVisible(field)) errors[field] = fieldErrorMessage(field, error);
  }

  return {
    values,
    errors,
    isValid: !hasErrors(fieldErrors),
    setValue: (field, value) => {
      setValues((current) => ({ ...current, [field]: value }));
    },
    touch: (field) => {
      setTouched((current) => new Set(current).add(field));
    },
    revealErrors: () => {
      setRevealed(true);
    },
  };
}
