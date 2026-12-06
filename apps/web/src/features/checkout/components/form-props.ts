/** Controlled form contract shared by the checkout forms: values in, changes out. */
export interface FormProps<TField extends string> {
  values: Record<TField, string>;
  errors: Partial<Record<TField, string>>;
  onChange: (field: TField, value: string) => void;
  onBlur: (field: TField) => void;
}
