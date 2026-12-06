import {
  DeliveryAddress,
  type DeliveryAddressInput,
} from '@modules/deliveries/domain/delivery-address.value-object';
import { Delivery, type NewDelivery } from '@modules/deliveries/domain/delivery.entity';
import { Quantity } from '@shared/domain/quantity.value-object';
import { CUSTOMER_ID } from '@test/builders/customer.builder';
import { PRODUCT_ID } from '@test/builders/product.builder';
import { NOW } from '@test/support/time';
import { unwrap } from '@test/support/unwrap';

export const DELIVERY_ID = '3c9e5a7b-1d2f-4e6a-9b8c-0d1e2f3a4b01';
export const TRANSACTION_ID = '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c01';

export const anAddressInput = (
  overrides: Partial<DeliveryAddressInput> = {},
): DeliveryAddressInput => ({
  addressLine: 'Calle 10 # 20-30',
  city: 'Medellín',
  region: 'Antioquia',
  postalCode: '050021',
  ...overrides,
});

export const anAddress = (overrides: Partial<DeliveryAddressInput> = {}): DeliveryAddress =>
  unwrap(DeliveryAddress.create(anAddressInput(overrides)));

class DeliveryBuilder {
  private props: NewDelivery = {
    id: DELIVERY_ID,
    transactionId: TRANSACTION_ID,
    customerId: CUSTOMER_ID,
    productId: PRODUCT_ID,
    quantity: unwrap(Quantity.create(1)),
    address: anAddress(),
    createdAt: NOW,
  };

  withId(id: string): this {
    this.props = { ...this.props, id };
    return this;
  }

  build(): Delivery {
    return Delivery.create(this.props);
  }
}

export const aDelivery = (): DeliveryBuilder => new DeliveryBuilder();
