import type { DeliveryAddress } from '@modules/deliveries/domain/delivery-address.value-object';
import type { Delivery } from '@modules/deliveries/domain/delivery.entity';
import type { DeliveryAddressResponseDto, DeliveryResponseDto } from './delivery-response.dto';

export const toDeliveryAddressResponse = (
  address: DeliveryAddress,
): DeliveryAddressResponseDto => ({
  addressLine: address.addressLine,
  city: address.city,
  region: address.region,
  postalCode: address.postalCode,
});

export const toDeliveryResponse = (delivery: Delivery): DeliveryResponseDto => ({
  id: delivery.id,
  transactionId: delivery.transactionId,
  customerId: delivery.customerId,
  productId: delivery.productId,
  quantity: delivery.quantity.value,
  address: toDeliveryAddressResponse(delivery.address),
  status: delivery.status,
  createdAt: delivery.createdAt.toISOString(),
});
