import { useId } from 'react';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Checkbox } from '@/shared/ui/checkbox';
import { PriceTag } from '@/shared/ui/price-tag';
import { Spinner } from '@/shared/ui/spinner';
import { Backdrop } from '@/shared/ui/backdrop';
import { formatCurrency } from '@/shared/lib/format-currency';
import { CARD_BRAND_NAME, CHECKOUT_TEXT } from '@/features/checkout/constants';
import type { AcceptanceTokens } from '@/features/checkout/domain/acceptance-tokens';
import { formatDeliveryAddress } from '@/features/checkout/domain/delivery-address';
import type { DeliveryFormValues } from '@/features/checkout/domain/delivery-validation';
import type { OrderSummary } from '@/features/checkout/domain/order-summary';
import type { CardSummary } from '@/features/checkout/domain/prepared-card';
import { CardBrandLogo } from '@/features/checkout/components/card-brand-logo';
import styles from './summary-backdrop.module.scss';

export type ConsentKey = 'terms' | 'personalData';

export interface SummaryBackdropProps {
  open: boolean;
  productName: string;
  quantity: number;
  currency: string;
  amounts: OrderSummary;
  card: CardSummary;
  delivery: DeliveryFormValues;
  acceptance: { tokens: AcceptanceTokens | null; failed: boolean; onRetry: () => void };
  consents: Record<ConsentKey, boolean>;
  onConsentChange: (consent: ConsentKey, value: boolean) => void;
  canPay: boolean;
  isPaying: boolean;
  payError?: string;
  onPay: () => void;
  onEdit: () => void;
}

const TEXT = CHECKOUT_TEXT.summary;

function ContractLink({ href, children }: { href: string; children: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={styles.link}>
      {children}
      <span className="visually-hidden"> {TEXT.newTab}</span>
    </a>
  );
}

function AcceptanceSection({
  acceptance,
  consents,
  onConsentChange,
  disabled,
}: Pick<SummaryBackdropProps, 'acceptance' | 'consents' | 'onConsentChange'> & {
  disabled: boolean;
}) {
  if (acceptance.failed) {
    return (
      <div className={styles.acceptance}>
        <Alert tone="danger">{TEXT.acceptanceError}</Alert>
        <Button variant="secondary" onClick={acceptance.onRetry}>
          {TEXT.retry}
        </Button>
      </div>
    );
  }
  if (!acceptance.tokens) return <Spinner label={TEXT.acceptanceLoading} />;

  const { endUserPolicy, personalDataAuthorization } = acceptance.tokens;
  return (
    <div className={styles.acceptance}>
      <Checkbox
        checked={consents.terms}
        disabled={disabled}
        onChange={(event) => {
          onConsentChange('terms', event.target.checked);
        }}
        label={
          <>
            {TEXT.acceptTerms}
            <ContractLink href={endUserPolicy.permalink}>{TEXT.termsLink}</ContractLink>
          </>
        }
      />
      <Checkbox
        checked={consents.personalData}
        disabled={disabled}
        onChange={(event) => {
          onConsentChange('personalData', event.target.checked);
        }}
        label={
          <>
            {TEXT.acceptPersonalData}
            <ContractLink href={personalDataAuthorization.permalink}>
              {TEXT.personalDataLink}
            </ContractLink>
          </>
        }
      />
    </div>
  );
}

export function SummaryBackdrop({
  open,
  productName,
  quantity,
  currency,
  amounts,
  card,
  delivery,
  acceptance,
  consents,
  onConsentChange,
  canPay,
  isPaying,
  payError,
  onPay,
  onEdit,
}: SummaryBackdropProps) {
  const consentHintId = useId();
  const needsConsent = !consents.terms || !consents.personalData;
  const rows = [
    { label: TEXT.product(productName, quantity), amount: amounts.productAmountInCents },
    { label: TEXT.baseFee, amount: amounts.baseFeeInCents },
    { label: TEXT.deliveryFee, amount: amounts.deliveryFeeInCents },
  ];

  return (
    <Backdrop open={open} title={TEXT.title} onClose={isPaying ? undefined : onEdit}>
      <div className={styles.content}>
        <dl className={styles.amounts}>
          {rows.map((row) => (
            <div key={row.label} className={styles.row}>
              <dt>{row.label}</dt>
              <dd>
                <PriceTag amountInCents={row.amount} currency={currency} />
              </dd>
            </div>
          ))}
          <div className={styles.totalRow}>
            <dt>{TEXT.total}</dt>
            <dd>
              <PriceTag amountInCents={amounts.totalInCents} currency={currency} size="xl" />
            </dd>
          </div>
        </dl>
        <dl className={styles.details}>
          <div>
            <dt className={styles.detailLabel}>{TEXT.paymentMethod}</dt>
            <dd className={styles.card}>
              <CardBrandLogo brand={card.brand} />
              {TEXT.card(CARD_BRAND_NAME[card.brand], card.lastFour)}
            </dd>
          </div>
          <div>
            <dt className={styles.detailLabel}>{TEXT.deliverTo}</dt>
            <dd>
              {delivery.fullName} · {formatDeliveryAddress(delivery)}
            </dd>
          </div>
        </dl>
        <AcceptanceSection
          acceptance={acceptance}
          consents={consents}
          onConsentChange={onConsentChange}
          disabled={isPaying}
        />
        {payError && <Alert tone="danger">{payError}</Alert>}
        <div className={styles.actions}>
          <Button
            fullWidth
            disabled={!canPay}
            loading={isPaying}
            aria-describedby={needsConsent ? consentHintId : undefined}
            onClick={onPay}
          >
            {TEXT.pay(formatCurrency(amounts.totalInCents, currency))}
          </Button>
          {needsConsent && (
            <p id={consentHintId} className={styles.hint}>
              {TEXT.consentRequired}
            </p>
          )}
          <Button variant="ghost" fullWidth disabled={isPaying} onClick={onEdit}>
            {TEXT.edit}
          </Button>
        </div>
      </div>
    </Backdrop>
  );
}
