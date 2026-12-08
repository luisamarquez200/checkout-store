import type { ReactNode } from 'react';
import { cx } from '@/shared/lib/class-names';
import styles from './card.module.scss';

export interface CardProps {
  as?: 'div' | 'section' | 'article';
  className?: string;
  'aria-labelledby'?: string;
  children: ReactNode;
}

export function Card({ as: Element = 'div', className, children, ...aria }: CardProps) {
  return (
    <Element {...aria} className={cx(styles.card, className)}>
      {children}
    </Element>
  );
}
