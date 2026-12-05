import { buildCustomer, mockCustomerRepository } from '../../../../test/fixtures/customers';
import { infrastructureError, notFound } from '../../../shared/domain-error';
import { err, ok } from '../../../shared/result';
import { GetCustomerUseCase } from './get-customer.use-case';

describe('GetCustomerUseCase', () => {
  const setup = () => {
    const repository = mockCustomerRepository();
    return { repository, useCase: new GetCustomerUseCase(repository) };
  };

  it('returns the customer when it exists', async () => {
    const { repository, useCase } = setup();
    const customer = buildCustomer();
    repository.findById.mockResolvedValue(ok(customer));

    await expect(useCase.execute(customer.id)).resolves.toEqual(ok(customer));
  });

  it('returns NOT_FOUND when it does not exist', async () => {
    const { repository, useCase } = setup();
    repository.findById.mockResolvedValue(ok(null));

    await expect(useCase.execute('missing')).resolves.toEqual(err(notFound('Customer', 'missing')));
  });

  it('propagates infrastructure errors', async () => {
    const { repository, useCase } = setup();
    const failure = err(infrastructureError('db down'));
    repository.findById.mockResolvedValue(failure);

    await expect(useCase.execute('customer-1')).resolves.toEqual(failure);
  });
});
