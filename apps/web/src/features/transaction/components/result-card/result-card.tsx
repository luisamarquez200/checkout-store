import { useEffect, useRef } from 'react';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { PriceTag } from '@/shared/ui/price-tag';
import { Spinner } from '@/shared/ui/spinner';
import { cx } from '@/shared/lib/class-names';
import { type StatusCopy, TRANSACTION_TEXT } from '@/features/transaction/constants';
import styles from './result-card.module.scss';

export interface ResultCardProps {
  copy: StatusCopy;
  reference: string;
  totalInCents: number;
  currency: string;
  cardLastFour: string;
  /** The purchased product; missing when the catalog is not loaded (e.g. after a reload). */
  item?: { name: string; imageUrl: string };
  quantity: number;
  deliveryAddress?: string;
  isOutOfStock: boolean;
  hasGivenUp: boolean;
  onCheckAgain: () => void;
  onFinish: () => void;
}

const ICON_PATH = {
  success: 'M7 12.5l3.5 3.5L17 9',
  danger: 'M8 8l8 8M16 8l-8 8',
} as const;

/** Thumbnails are the 600 × 600 product photos scaled down by CSS. */
const THUMBNAIL_SIZE = 600;

function PurchasedItem({
  item,
  quantity,
}: {
  item: { name: string; imageUrl: string };
  quantity: number;
}) {
  return (
    <div className={styles.item}>
      <img
        className={styles.thumbnail}
        src={item.imageUrl}
        alt=""
        width={THUMBNAIL_SIZE}
        height={THUMBNAIL_SIZE}
        decoding="async"
      />
      <div className={styles.itemText}>
        <p className={styles.itemName}>{item.name}</p>
        <p className={styles.itemQuantity}>{TRANSACTION_TEXT.quantity(quantity)}</p>
      </div>
    </div>
  );
}

function StatusIcon({ tone }: Pick<StatusCopy, 'tone'>) {
  if (tone === 'pending') return <Spinner label={TRANSACTION_TEXT.checking} />;
  return (
    <svg className={cx(styles.icon, styles[tone])} viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="11" />
      <path d={ICON_PATH[tone]} />
    </svg>
  );
}

export function ResultCard({
  copy,
  reference,
  totalInCents,
  currency,
  cardLastFour,
  item,
  quantity,
  deliveryAddress,
  isOutOfStock,
  hasGivenUp,
  onCheckAgain,
  onFinish,
}: ResultCardProps) {
  const isPending = copy.tone === 'pending';
  const titleRef = useRef<HTMLHeadingElement>(null);

  // The step changed without a navigation: move focus so screen readers announce the result.
  useEffect(() => {
    titleRef.current?.focus();
  }, [copy.title]);

  return (
    <Card as="section" className={styles.card} aria-labelledby="result-title">
      <StatusIcon tone={copy.tone} />
      <h1
        ref={titleRef}
        id="result-title"
        className={cx(styles.title, styles[copy.tone])}
        tabIndex={-1}
      >
        {copy.title}
      </h1>
      <p className={styles.description}>{copy.description}</p>
      {isOutOfStock && <Alert tone="danger">{TRANSACTION_TEXT.outOfStock}</Alert>}
      {item && <PurchasedItem item={item} quantity={quantity} />}
      <dl className={styles.details}>
        <div className={styles.row}>
          <dt>{TRANSACTION_TEXT.reference}</dt>
          <dd className={styles.reference}>{reference}</dd>
        </div>
        <div className={styles.row}>
          <dt>{TRANSACTION_TEXT.card}</dt>
          <dd>{TRANSACTION_TEXT.cardEnding(cardLastFour)}</dd>
        </div>
        {deliveryAddress && (
          <div className={styles.row}>
            <dt>{TRANSACTION_TEXT.deliverTo}</dt>
            <dd className={styles.address}>{deliveryAddress}</dd>
          </div>
        )}
        <div className={styles.row}>
          <dt>{TRANSACTION_TEXT.total}</dt>
          <dd>
            <PriceTag amountInCents={totalInCents} currency={currency} />
          </dd>
        </div>
      </dl>
      {hasGivenUp && (
        <div className={styles.retry}>
          <Alert>{TRANSACTION_TEXT.stillPending}</Alert>
          <Button variant="secondary" onClick={onCheckAgain}>
            {TRANSACTION_TEXT.checkAgain}
          </Button>
        </div>
      )}
      <Button fullWidth variant={isPending ? 'ghost' : 'primary'} onClick={onFinish}>
        {TRANSACTION_TEXT.backToStore}
      </Button>
    </Card>
  );
}
