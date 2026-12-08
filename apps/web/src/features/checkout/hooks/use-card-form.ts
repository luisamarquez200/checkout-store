import { detectCardBrand } from '@/features/checkout/domain/card-brand';
import { formatExpiry } from '@/features/checkout/domain/card-expiry';
import { digitsOnly, formatCardNumber } from '@/features/checkout/domain/card-number';
import {
  type CardField,
  type CardFormValues,
  validateCard,
} from '@/features/checkout/domain/card-validation';
import { useFormFields } from './use-form-fields';

const CARD_FIELDS: readonly CardField[] = ['number', 'holder', 'expiry', 'cvc'];
const EMPTY_CARD: CardFormValues = { number: '', holder: '', expiry: '', cvc: '' };
const MAX_CVC_DIGITS = 4;

const FORMATTERS: Record<CardField, (value: string) => string> = {
  number: formatCardNumber,
  holder: (value) => value,
  expiry: formatExpiry,
  cvc: (value) => digitsOnly(value).slice(0, MAX_CVC_DIGITS),
};

/** Card data lives only in this component state: never in Redux, storage or logs. */
export function useCardForm() {
  const form = useFormFields(CARD_FIELDS, EMPTY_CARD, (values) => validateCard(values, new Date()));

  return {
    ...form,
    brand: detectCardBrand(form.values.number),
    change: (field: CardField, value: string) => {
      form.setValue(field, FORMATTERS[field](value));
    },
  };
}

export type CardFormState = ReturnType<typeof useCardForm>;
