import { buildDeliveryAddress } from '../../../../test/fixtures/deliveries';
import { invalidInput } from '../../../shared/domain-error';
import { err, ok } from '../../../shared/result';
import { createDelivery, validateDeliveryAddress } from './delivery';

describe('delivery', () => {
  describe('validateDeliveryAddress', () => {
    it('trims every field', () => {
      const input = buildDeliveryAddress({ addressLine: ' Calle 10 # 20-30 ', city: ' Medellín ' });

      expect(validateDeliveryAddress(input)).toEqual(
        ok({
          addressLine: 'Calle 10 # 20-30',
          city: 'Medellín',
          region: 'Antioquia',
          postalCode: '050021',
        }),
      );
    });

    it.each([undefined, '  '])('omits an empty postal code (%p)', (postalCode) => {
      const result = validateDeliveryAddress(buildDeliveryAddress({ postalCode }));

      expect(result).toEqual(
        ok({ addressLine: 'Calle 10 # 20-30', city: 'Medellín', region: 'Antioquia' }),
      );
    });

    it('reports every invalid field', () => {
      const input = { addressLine: 'x', city: '', region: 'A', postalCode: '12' };

      expect(validateDeliveryAddress(input)).toEqual(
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

  it('creates a pending delivery', () => {
    const address = buildDeliveryAddress();
    const delivery = createDelivery(
      { transactionId: 't-1', customerId: 'c-1', productId: 'p-1', quantity: 2, address },
      'delivery-9',
      new Date('2026-02-03T04:05:06.000Z'),
    );

    expect(delivery).toEqual({
      id: 'delivery-9',
      transactionId: 't-1',
      customerId: 'c-1',
      productId: 'p-1',
      quantity: 2,
      address,
      status: 'PENDING',
      createdAt: '2026-02-03T04:05:06.000Z',
    });
  });
});
