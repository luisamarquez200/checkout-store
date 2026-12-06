import { Card } from '@/shared/ui/card';
import { Skeleton } from '@/shared/ui/skeleton';
import styles from './product-list-skeleton.module.scss';

export interface ProductListSkeletonProps {
  count?: number;
  /** Announced to screen readers while the placeholders are visible. */
  label: string;
}

export function ProductListSkeleton({ count = 2, label }: ProductListSkeletonProps) {
  const placeholders = Array.from({ length: count }, (_, index) => index);

  return (
    <div className={styles.list} role="status" aria-label={label}>
      {placeholders.map((index) => (
        <Card key={index}>
          <Skeleton shape="image" />
          <Skeleton />
          <Skeleton />
          <Skeleton shape="block" />
        </Card>
      ))}
    </div>
  );
}
