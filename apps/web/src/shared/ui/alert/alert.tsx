import type { ReactNode } from 'react';
import { cx } from '@/shared/lib/class-names';
import styles from './alert.module.scss';

export interface AlertProps {
  tone?: 'info' | 'danger';
  children: ReactNode;
}

/** Errors interrupt (role=alert); information is announced politely (role=status). */
export function Alert({ tone = 'info', children }: AlertProps) {
  return (
    <div role={tone === 'danger' ? 'alert' : 'status'} className={cx(styles.alert, styles[tone])}>
      {children}
    </div>
  );
}
