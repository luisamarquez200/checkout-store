import type { HTMLInputAutoCompleteAttribute, HTMLAttributes } from 'react';
import { TextField } from '@/shared/ui/text-field';
import { CHECKOUT_TEXT } from '@/features/checkout/constants';
import type { DeliveryField } from '@/features/checkout/domain/delivery-validation';
import type { FormProps } from '@/features/checkout/components/form-props';
import styles from './delivery-form.module.scss';

interface FieldConfig {
  field: DeliveryField;
  autoComplete: HTMLInputAutoCompleteAttribute;
  type?: 'text' | 'email' | 'tel';
  inputMode?: HTMLAttributes<HTMLInputElement>['inputMode'];
}

const FIELDS: readonly FieldConfig[] = [
  { field: 'fullName', autoComplete: 'name' },
  { field: 'email', autoComplete: 'email', type: 'email', inputMode: 'email' },
  { field: 'phone', autoComplete: 'tel', type: 'tel', inputMode: 'tel' },
  { field: 'addressLine', autoComplete: 'street-address' },
  { field: 'city', autoComplete: 'address-level2' },
  { field: 'region', autoComplete: 'address-level1' },
  { field: 'postalCode', autoComplete: 'postal-code', inputMode: 'numeric' },
];

export type DeliveryFormProps = FormProps<DeliveryField>;

export function DeliveryForm({ values, errors, onChange, onBlur }: DeliveryFormProps) {
  return (
    <fieldset className={styles.form}>
      <legend className={styles.legend}>{CHECKOUT_TEXT.payment.deliverySection}</legend>
      {FIELDS.map(({ field, autoComplete, type = 'text', inputMode }) => (
        <TextField
          key={field}
          label={CHECKOUT_TEXT.delivery[field]}
          type={type}
          inputMode={inputMode}
          autoComplete={autoComplete}
          value={values[field]}
          error={errors[field]}
          onChange={(event) => {
            onChange(field, event.target.value);
          }}
          onBlur={() => {
            onBlur(field);
          }}
        />
      ))}
    </fieldset>
  );
}
