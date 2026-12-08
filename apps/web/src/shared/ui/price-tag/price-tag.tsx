import { cx } from '@/shared/lib/class-names';
import { formatCurrency } from '@/shared/lib/format-currency';
import styles from './price-tag.module.scss';

export interface PriceTagProps {
  amountInCents: number;
  currency?: string;
  size?: 'md' | 'lg' | 'xl';
}

export function PriceTag({ amountInCents, currency = 'COP', size = 'md' }: PriceTagProps) {
  return (
    <data value={amountInCents} className={cx(styles.price, styles[size])}>
      {formatCurrency(amountInCents, currency)}
    </data>
  );
}
