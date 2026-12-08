import { z } from 'zod';
import { DeliveryAddress } from '@modules/deliveries/domain/delivery-address.value-object';
import { Delivery, DeliveryStatus } from '@modules/deliveries/domain/delivery.entity';
import { Quantity } from '@shared/domain/quantity.value-object';
import { type ItemMapper, parseItem } from '@shared/infrastructure/dynamodb/item-mapper';
import { combine, map } from '@shared/result';
import { toFieldValidation } from '@shared/validation';

export const addressItemSchema = z.object({
  addressLine: z.string(),
  city: z.string(),
  region: z.string(),
  postalCode: z.string().optional(),
});

export const toAddressItem = (address: DeliveryAddress) => ({
  addressLine: address.addressLine,
  city: address.city,
  region: address.region,
  postalCode: address.postalCode,
});

const deliveryItemSchema = z.object({
  id: z.string(),
  transactionId: z.string(),
  customerId: z.string(),
  productId: z.string(),
  quantity: z.number(),
  address: addressItemSchema,
  status: z.enum(DeliveryStatus),
  createdAt: z.iso.datetime(),
});

export const deliveryItemMapper: ItemMapper<Delivery> = {
  toItem: (delivery) => ({
    id: delivery.id,
    transactionId: delivery.transactionId,
    customerId: delivery.customerId,
    productId: delivery.productId,
    quantity: delivery.quantity.value,
    address: toAddressItem(delivery.address),
    status: delivery.status,
    createdAt: delivery.createdAt.toISOString(),
  }),
  fromItem: (item) =>
    parseItem('delivery', deliveryItemSchema, item, (data) =>
      map(
        combine([
          toFieldValidation(Quantity.create(data.quantity)),
          toFieldValidation(DeliveryAddress.create(data.address)),
        ]),
        ([quantity, address]) =>
          Delivery.restore({ ...data, quantity, address, createdAt: new Date(data.createdAt) }),
      ),
    ),
};
