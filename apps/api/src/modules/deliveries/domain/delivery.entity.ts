import type { Quantity } from '@shared/domain/quantity.value-object';
import type { DeliveryAddress } from './delivery-address.value-object';

export const DeliveryStatus = { PENDING: 'PENDING' } as const;
export type DeliveryStatus = (typeof DeliveryStatus)[keyof typeof DeliveryStatus];

export interface DeliveryProps {
  id: string;
  transactionId: string;
  customerId: string;
  productId: string;
  quantity: Quantity;
  address: DeliveryAddress;
  status: DeliveryStatus;
  createdAt: Date;
}

export type NewDelivery = Omit<DeliveryProps, 'status'>;

export class Delivery {
  readonly id: string;
  readonly transactionId: string;
  readonly customerId: string;
  readonly productId: string;
  readonly quantity: Quantity;
  readonly address: DeliveryAddress;
  readonly status: DeliveryStatus;
  readonly createdAt: Date;

  private constructor(props: DeliveryProps) {
    this.id = props.id;
    this.transactionId = props.transactionId;
    this.customerId = props.customerId;
    this.productId = props.productId;
    this.quantity = props.quantity;
    this.address = props.address;
    this.status = props.status;
    this.createdAt = props.createdAt;
    Object.freeze(this);
  }

  /** A new delivery always starts PENDING, waiting to be dispatched. */
  static create(props: NewDelivery): Delivery {
    return new Delivery({ ...props, status: DeliveryStatus.PENDING });
  }

  /** Rebuilds a persisted delivery; its data was validated when it was read. */
  static restore(props: DeliveryProps): Delivery {
    return new Delivery(props);
  }
}
