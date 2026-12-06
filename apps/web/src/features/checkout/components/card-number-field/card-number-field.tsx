import { TextField, type TextFieldProps } from '@/shared/ui/text-field';
import type { CardBrand } from '@/features/checkout/domain/card-brand';
import { CardBrandLogo } from '@/features/checkout/components/card-brand-logo';

/** Longest formatted number: 19 digits plus 4 spaces. */
const MAX_FORMATTED_LENGTH = 23;

export interface CardNumberFieldProps extends Omit<
  TextFieldProps,
  'rightSlot' | 'inputMode' | 'autoComplete' | 'maxLength'
> {
  brand: CardBrand | null;
}

/** Composition, not configuration: TextField + numeric keyboard + the detected brand logo. */
export function CardNumberField({ brand, ...fieldProps }: CardNumberFieldProps) {
  return (
    <TextField
      {...fieldProps}
      inputMode="numeric"
      autoComplete="cc-number"
      maxLength={MAX_FORMATTED_LENGTH}
      rightSlot={brand ? <CardBrandLogo brand={brand} /> : undefined}
    />
  );
}
