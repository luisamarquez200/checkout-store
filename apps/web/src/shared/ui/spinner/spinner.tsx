import { cx } from '@/shared/lib/class-names';
import styles from './spinner.module.scss';

export interface SpinnerProps {
  /** Announced to assistive technology; omit when a parent already announces the busy state. */
  label?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function Spinner({ label, size = 'md' }: SpinnerProps) {
  const spinner = <span className={cx(styles.spinner, styles[size])} aria-hidden="true" />;
  if (!label) return spinner;
  return (
    <span role="status" className={styles.wrapper}>
      {spinner}
      <span className="visually-hidden">{label}</span>
    </span>
  );
}
