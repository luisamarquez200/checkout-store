import { invalidInput } from '@shared/domain-error';
import { err } from '@shared/result';
import { aDelivery, anAddressInput } from '@test/builders/delivery.builder';
import { unwrap } from '@test/support/unwrap';
import { DeliveryAddress } from './delivery-address.value-object';
import { Delivery, DeliveryStatus } from './delivery.entity';

describe('DeliveryAddress', () => {
  it('treats a blank postal code as missing', () => {
    expect(unwrap(DeliveryAddress.create(anAddressInput({ postalCode: ' ' }))).postalCode).toBe(
      undefined,
    );
  });

  it('reports every invalid field at once', () => {
    const result = DeliveryAddress.create({
      addressLine: 'x',
      city: 'M',
      region: '',
      postalCode: '12',
    });

    expect(result).toEqual(
      err(
        invalidInput([
          'addressLine must have between 5 and 200 characters',
          'city must have between 2 and 80 characters',
          'region must have between 2 and 80 characters',
          'postalCode has an invalid format',
        ]),
      ),
    );
  });
});

describe('Delivery', () => {
  it('starts PENDING', () => {
    expect(aDelivery().build().status).toBe(DeliveryStatus.PENDING);
  });

  it('restores a stored delivery as it was', () => {
    const delivery = aDelivery().build();

    const { id, transactionId, customerId, productId, quantity, address, status, createdAt } =
      delivery;

    const restored = Delivery.restore({
      id,
      transactionId,
      customerId,
      productId,
      quantity,
      address,
      status,
      createdAt,
    });

    expect(restored).toEqual(delivery);
  });
});
