import { cx } from '@/shared/lib/class-names';
import styles from './skeleton.module.scss';

export interface SkeletonProps {
  shape?: 'text' | 'block' | 'image';
}

/** Placeholder while content loads; hidden from assistive technology. */
export function Skeleton({ shape = 'text' }: SkeletonProps) {
  return <span className={cx(styles.skeleton, styles[shape])} aria-hidden="true" />;
}
