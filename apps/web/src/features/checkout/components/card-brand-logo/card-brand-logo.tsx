import { CardBrand } from '@/features/checkout/domain/card-brand';
import { CARD_BRAND_NAME } from '@/features/checkout/constants';
import styles from './card-brand-logo.module.scss';

export interface CardBrandLogoProps {
  brand: CardBrand;
}

export function CardBrandLogo({ brand }: CardBrandLogoProps) {
  return (
    <svg
      className={styles.logo}
      viewBox="0 0 48 32"
      width="40"
      height="26"
      role="img"
      aria-label={CARD_BRAND_NAME[brand]}
    >
      {brand === CardBrand.VISA ? (
        <>
          <rect width="48" height="32" rx="4" className={styles.visaBackground} />
          <text x="24" y="21" textAnchor="middle" className={styles.visaText}>
            VISA
          </text>
        </>
      ) : (
        <>
          <rect width="48" height="32" rx="4" className={styles.mastercardBackground} />
          <circle cx="19" cy="16" r="9" className={styles.mastercardRed} />
          <circle cx="29" cy="16" r="9" className={styles.mastercardYellow} />
        </>
      )}
    </svg>
  );
}
