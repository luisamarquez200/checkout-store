import { TextField } from '@/shared/ui/text-field';
import { CHECKOUT_TEXT } from '@/features/checkout/constants';
import type { CardBrand } from '@/features/checkout/domain/card-brand';
import type { CardField } from '@/features/checkout/domain/card-validation';
import { CardNumberField } from '@/features/checkout/components/card-number-field';
import type { FormProps } from '@/features/checkout/components/form-props';
import styles from './card-form.module.scss';

export interface CardFormProps extends FormProps<CardField> {
  brand: CardBrand | null;
}

const TEXT = CHECKOUT_TEXT.card;

export function CardForm({ values, errors, brand, onChange, onBlur }: CardFormProps) {
  const bind = (field: CardField) => ({
    value: values[field],
    error: errors[field],
    onChange: (event: { target: { value: string } }) => {
      onChange(field, event.target.value);
    },
    onBlur: () => {
      onBlur(field);
    },
  });

  return (
    <fieldset className={styles.form}>
      <legend className={styles.legend}>{CHECKOUT_TEXT.payment.cardSection}</legend>
      <CardNumberField label={TEXT.number} brand={brand} {...bind('number')} />
      <TextField label={TEXT.holder} autoComplete="cc-name" {...bind('holder')} />
      <div className={styles.row}>
        <TextField
          label={TEXT.expiry}
          inputMode="numeric"
          autoComplete="cc-exp"
          placeholder="MM/AA"
          maxLength={5}
          {...bind('expiry')}
        />
        <TextField
          label={TEXT.cvc}
          hint={TEXT.cvcHint}
          inputMode="numeric"
          autoComplete="cc-csc"
          maxLength={4}
          {...bind('cvc')}
        />
      </div>
    </fieldset>
  );
}
