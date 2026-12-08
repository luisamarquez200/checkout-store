import type { HttpError } from '@/shared/lib/http-client';
import { HttpErrorKind } from '@/shared/lib/http-client';
import { CardBrand } from './domain/card-brand';
import type { CardField } from './domain/card-validation';
import type { DeliveryField } from './domain/delivery-validation';
import { FieldError } from './domain/field-error';

export const CHECKOUT_TEXT = {
  steps: ['Producto', 'Pago', 'Resumen', 'Resultado'],
  stepsLabel: 'Pasos de la compra',
  payment: {
    title: 'Pago con tarjeta',
    cardSection: 'Tarjeta de crédito',
    deliverySection: 'Datos de entrega',
    submit: 'Continuar',
    close: 'Cerrar pago',
    secureNote: 'Los datos de tu tarjeta van cifrados a la pasarela; no los guardamos.',
  },
  card: {
    number: 'Número de tarjeta',
    holder: 'Nombre en la tarjeta',
    expiry: 'Vence (MM/AA)',
    cvc: 'CVC',
    cvcHint: '3 o 4 dígitos al respaldo',
  },
  delivery: {
    fullName: 'Nombre completo',
    email: 'Correo electrónico',
    phone: 'Celular',
    addressLine: 'Dirección',
    city: 'Ciudad',
    region: 'Departamento',
    postalCode: 'Código postal (opcional)',
  },
  summary: {
    title: 'Resumen de tu compra',
    product: (name: string, quantity: number) => `${name} × ${quantity}`,
    baseFee: 'Tarifa base',
    deliveryFee: 'Envío',
    total: 'Total',
    card: (brand: string, lastFour: string) => `${brand} terminada en ${lastFour}`,
    deliverTo: 'Entregar en',
    paymentMethod: 'Medio de pago',
    acceptTerms: 'Acepto los ',
    termsLink: 'términos y condiciones',
    acceptPersonalData: 'Autorizo el ',
    personalDataLink: 'tratamiento de mis datos personales',
    acceptanceLoading: 'Cargando condiciones de pago',
    acceptanceError: 'No pudimos cargar las condiciones de pago.',
    retry: 'Reintentar',
    pay: (total: string) => `Pagar ${total}`,
    consentRequired: 'Acepta los términos para continuar',
    edit: 'Editar pago',
    newTab: '(se abre en otra pestaña)',
  },
  errors: {
    required: 'Este campo es obligatorio',
    expired: 'La tarjeta está vencida',
    unsupportedBrand: 'Solo aceptamos VISA y MasterCard',
    invalid: {
      number: 'Revisa el número de la tarjeta',
      holder: 'Escribe el nombre como aparece en la tarjeta',
      expiry: 'Usa el formato MM/AA',
      cvc: 'El CVC tiene 3 o 4 dígitos',
      fullName: 'Escribe tu nombre completo',
      email: 'Escribe un correo válido',
      phone: 'Escribe un celular válido (7 a 15 dígitos)',
      addressLine: 'Escribe una dirección válida',
      city: 'Escribe una ciudad válida',
      region: 'Escribe un departamento válido',
      postalCode: 'El código postal tiene 6 dígitos',
    } satisfies Record<CardField | DeliveryField, string>,
    tokenizationRejected: 'La pasarela rechazó la tarjeta. Revisa los datos e inténtalo de nuevo.',
    tokenizationUnavailable:
      'No pudimos validar la tarjeta. Revisa tu conexión e inténtalo de nuevo.',
  },
} as const;

export const CARD_BRAND_NAME: Record<CardBrand, string> = {
  [CardBrand.VISA]: 'VISA',
  [CardBrand.MASTERCARD]: 'MasterCard',
};

export const fieldErrorMessage = (field: CardField | DeliveryField, error: FieldError): string => {
  switch (error) {
    case FieldError.REQUIRED:
      return CHECKOUT_TEXT.errors.required;
    case FieldError.EXPIRED:
      return CHECKOUT_TEXT.errors.expired;
    case FieldError.UNSUPPORTED_BRAND:
      return CHECKOUT_TEXT.errors.unsupportedBrand;
    case FieldError.INVALID:
      return CHECKOUT_TEXT.errors.invalid[field];
  }
};

/** 4xx means the gateway refused the card data; anything else is worth retrying. */
export const tokenizationErrorMessage = ({ kind, status = 0 }: HttpError): string =>
  kind === HttpErrorKind.HTTP && status < 500
    ? CHECKOUT_TEXT.errors.tokenizationRejected
    : CHECKOUT_TEXT.errors.tokenizationUnavailable;
