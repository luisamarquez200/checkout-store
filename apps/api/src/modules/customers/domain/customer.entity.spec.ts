import { invalidInput } from '@shared/domain-error';
import { err } from '@shared/result';
import { NOW } from '@test/support/time';
import { unwrap } from '@test/support/unwrap';
import { Customer } from './customer.entity';
import { Email } from './email.value-object';

const input = {
  id: 'customer-1',
  fullName: '  Ana Gómez ',
  email: ' Ana@Example.com ',
  phone: '+573001234567',
  createdAt: NOW,
};

describe('Email', () => {
  it('normalizes case and surrounding spaces', () => {
    expect(unwrap(Email.create(' Ana@Example.COM ')).value).toBe('ana@example.com');
  });

  it.each(['ana', 'ana@example', `${'a'.repeat(250)}@x.co`, 42])('rejects %p', (value) => {
    expect(Email.create(value)).toEqual(err(invalidInput(['email has an invalid format'])));
  });
});

describe('Customer', () => {
  it('creates a customer with trimmed and normalized contact data', () => {
    const customer = unwrap(Customer.create(input));

    expect(customer).toMatchObject({
      id: 'customer-1',
      fullName: 'Ana Gómez',
      phone: '+573001234567',
    });
    expect(customer.email.value).toBe('ana@example.com');
  });

  it('reports every invalid field at once', () => {
    const result = Customer.create({ ...input, fullName: 'A', email: 'bad', phone: '12' });

    expect(result).toEqual(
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
