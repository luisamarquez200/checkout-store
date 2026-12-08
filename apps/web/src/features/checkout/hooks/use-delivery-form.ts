import {
  type DeliveryField,
  type DeliveryFormValues,
  validateDelivery,
} from '@/features/checkout/domain/delivery-validation';
import { useFormFields } from './use-form-fields';

const DELIVERY_FIELDS: readonly DeliveryField[] = [
  'fullName',
  'email',
  'phone',
  'addressLine',
  'city',
  'region',
  'postalCode',
];

export const EMPTY_DELIVERY: DeliveryFormValues = {
  fullName: '',
  email: '',
  phone: '',
  addressLine: '',
  city: '',
  region: '',
  postalCode: '',
};

export function useDeliveryForm(saved: DeliveryFormValues | null) {
  const form = useFormFields(DELIVERY_FIELDS, saved ?? EMPTY_DELIVERY, validateDelivery);
  return { ...form, change: form.setValue };
}

export type DeliveryFormState = ReturnType<typeof useDeliveryForm>;
