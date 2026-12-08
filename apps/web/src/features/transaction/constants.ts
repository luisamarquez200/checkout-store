import { type HttpError, HttpErrorKind } from '@/shared/lib/http-client';
import { TransactionStatus } from './domain/transaction';

const HTTP_BAD_REQUEST = 400;
const HTTP_CONFLICT = 409;

export type ResultTone = 'success' | 'danger' | 'pending';

export interface StatusCopy {
  tone: ResultTone;
  title: string;
  description: string;
}

export const TRANSACTION_TEXT = {
  status: {
    [TransactionStatus.PENDING]: {
      tone: 'pending',
      title: 'Estamos confirmando tu pago',
      description: 'Esto puede tardar unos segundos. No cierres esta página.',
    },
    [TransactionStatus.APPROVED]: {
      tone: 'success',
      title: '¡Pago aprobado!',
      description: 'Recibimos tu pago y ya preparamos tu envío.',
    },
    [TransactionStatus.DECLINED]: {
      tone: 'danger',
      title: 'Pago rechazado',
      description: 'La entidad financiera rechazó el pago. No se hizo ningún cobro.',
    },
    [TransactionStatus.VOIDED]: {
      tone: 'danger',
      title: 'Pago anulado',
      description: 'El pago fue anulado. No se hizo ningún cobro.',
    },
    [TransactionStatus.ERROR]: {
      tone: 'danger',
      title: 'No pudimos procesar el pago',
      description: 'Ocurrió un error con la pasarela. Puedes intentarlo de nuevo.',
    },
  } satisfies Record<TransactionStatus, StatusCopy>,
  outOfStock:
    'Tu pago fue aprobado, pero el producto se agotó mientras pagabas. Te contactaremos para el reembolso.',
  reference: 'Referencia',
  quantity: (quantity: number) => `Cantidad: ${quantity}`,
  deliverTo: 'Entrega',
  total: 'Total',
  card: 'Tarjeta',
  cardEnding: (lastFour: string) => `•••• ${lastFour}`,
  checking: 'Consultando el estado del pago',
  stillPending: 'Tu pago sigue en proceso. Consulta de nuevo en un momento.',
  checkAgain: 'Consultar de nuevo',
  backToStore: 'Volver a la tienda',
  paymentErrors: {
    outOfStock: 'Ya no hay unidades suficientes de este producto.',
    invalid: 'Revisa los datos de la compra e inténtalo de nuevo.',
    unavailable: 'No pudimos procesar el pago. Revisa tu conexión e inténtalo de nuevo.',
  },
} as const;

export const paymentErrorMessage = ({ kind, status }: HttpError): string => {
  if (kind !== HttpErrorKind.HTTP) return TRANSACTION_TEXT.paymentErrors.unavailable;
  if (status === HTTP_CONFLICT) return TRANSACTION_TEXT.paymentErrors.outOfStock;
  if (status === HTTP_BAD_REQUEST) return TRANSACTION_TEXT.paymentErrors.invalid;
  return TRANSACTION_TEXT.paymentErrors.unavailable;
};
