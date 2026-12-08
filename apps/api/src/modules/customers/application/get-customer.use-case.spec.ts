import { infrastructureError, notFound } from '@shared/domain-error';
import { err, ok } from '@shared/result';
import { aCustomer } from '@test/builders/customer.builder';
import { InMemoryCustomerRepository } from '@test/fakes/in-memory-customer.repository';
import { GetCustomerUseCase } from './get-customer.use-case';

describe('GetCustomerUseCase', () => {
  const customer = aCustomer().build();
  const setup = () => {
    const customers = new InMemoryCustomerRepository([customer]);
    return { customers, useCase: new GetCustomerUseCase(customers) };
  };

  it('returns the customer when it exists', async () => {
    const { useCase } = setup();

    await expect(useCase.execute(customer.id)).resolves.toEqual(ok(customer));
  });

  it('returns NOT_FOUND when it does not exist', async () => {
    const { useCase } = setup();

    await expect(useCase.execute('missing')).resolves.toEqual(err(notFound('Customer', 'missing')));
  });

  it('propagates infrastructure errors', async () => {
    const { customers, useCase } = setup();
    jest.spyOn(customers, 'findById').mockResolvedValueOnce(err(infrastructureError('down')));

    await expect(useCase.execute(customer.id)).resolves.toEqual(err(infrastructureError('down')));
  });
});
