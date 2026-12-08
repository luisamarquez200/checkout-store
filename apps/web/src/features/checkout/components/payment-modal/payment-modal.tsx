import type { SubmitEvent } from 'react';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Modal } from '@/shared/ui/modal';
import { CHECKOUT_TEXT } from '@/features/checkout/constants';
import { CardForm, type CardFormProps } from '@/features/checkout/components/card-form';
import { DeliveryForm, type DeliveryFormProps } from '@/features/checkout/components/delivery-form';
import styles from './payment-modal.module.scss';

export interface PaymentModalProps {
  open: boolean;
  card: CardFormProps;
  delivery: DeliveryFormProps;
  isSubmitting: boolean;
  errorMessage?: string;
  onSubmit: () => void;
  onClose: () => void;
}

const TEXT = CHECKOUT_TEXT.payment;

export function PaymentModal({
  open,
  card,
  delivery,
  isSubmitting,
  errorMessage,
  onSubmit,
  onClose,
}: PaymentModalProps) {
  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit();
  };

  return (
    <Modal open={open} title={TEXT.title} closeLabel={TEXT.close} onClose={onClose}>
      <form className={styles.form} noValidate onSubmit={handleSubmit}>
        <CardForm {...card} />
        <p className={styles.note}>{TEXT.secureNote}</p>
        <DeliveryForm {...delivery} />
        {errorMessage && <Alert tone="danger">{errorMessage}</Alert>}
        <Button type="submit" fullWidth loading={isSubmitting}>
          {TEXT.submit}
        </Button>
      </form>
    </Modal>
  );
}
