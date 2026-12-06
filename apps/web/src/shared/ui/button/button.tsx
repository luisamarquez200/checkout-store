import type { ComponentPropsWithRef, ReactNode } from 'react';
import { cx } from '@/shared/lib/class-names';
import { Spinner } from '@/shared/ui/spinner';
import styles from './button.module.scss';

export interface ButtonProps extends ComponentPropsWithRef<'button'> {
  variant?: 'primary' | 'secondary' | 'ghost';
  fullWidth?: boolean;
  /** Keeps the label for layout, shows a spinner and blocks clicks (no double submit). */
  loading?: boolean;
  children: ReactNode;
}

export function Button({
  variant = 'primary',
  fullWidth = false,
  loading = false,
  disabled,
  type = 'button',
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      disabled={disabled === true || loading}
      aria-busy={loading || undefined}
      className={cx(styles.button, styles[variant], fullWidth && styles.fullWidth, className)}
    >
      {loading && (
        <span className={styles.spinner}>
          <Spinner size="sm" />
        </span>
      )}
      <span className={cx(loading && styles.hiddenLabel)}>{children}</span>
    </button>
  );
}
