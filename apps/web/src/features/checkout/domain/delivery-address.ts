import type { DeliveryFormValues } from './delivery-validation';

export type DeliveryAddress = Pick<DeliveryFormValues, 'addressLine' | 'city' | 'region'>;

/** One-line address as the customer typed it: "Calle 10 # 20-30, Medellín, Antioquia". */
export const formatDeliveryAddress = ({ addressLine, city, region }: DeliveryAddress): string =>
  [addressLine, city, region]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(', ');
