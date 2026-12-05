import { buildCustomerData } from '../../../../test/fixtures/customers';
import { invalidInput } from '../../../shared/domain-error';
import { err, ok } from '../../../shared/result';
import { createCustomer, validateCustomerData } from './customer';

describe('customer', () => {
  describe('validateCustomerData', () => {
    it('trims values and normalizes the email', () => {
      const input = buildCustomerData({
        fullName: '  Ana Gómez ',
        email: ' ANA@Example.com ',
        phone: '+573001234567',
      });

      expect(validateCustomerData(input)).toEqual(
        ok({ fullName: 'Ana Gómez', email: 'ana@example.com', phone: '+573001234567' }),
      );
    });

    it('reports every invalid field', () => {
      const input = buildCustomerData({ fullName: 'A', email: 'not-an-email', phone: '12' });

      expect(validateCustomerData(input)).toEqual(
        err(
          invalidInput([
            'fullName must have between 3 and 100 characters',
            'email has an invalid format',
            'phone has an invalid format',
          ]),
        ),
      );
    });
  });

  it('creates a customer with id and creation date', () => {
    const data = buildCustomerData();

    expect(createCustomer(data, 'customer-9', new Date('2026-02-03T04:05:06.000Z'))).toEqual({
      id: 'customer-9',
      ...data,
      createdAt: '2026-02-03T04:05:06.000Z',
    });
  });
});
