import { buildDelivery, mockDeliveryRepository } from '../../../../test/fixtures/deliveries';
import { infrastructureError, notFound } from '../../../shared/domain-error';
import { err, ok } from '../../../shared/result';
import { GetDeliveryUseCase } from './get-delivery.use-case';

describe('GetDeliveryUseCase', () => {
  const setup = () => {
    const repository = mockDeliveryRepository();
    return { repository, useCase: new GetDeliveryUseCase(repository) };
  };

  it('returns the delivery when it exists', async () => {
    const { repository, useCase } = setup();
    const delivery = buildDelivery();
    repository.findById.mockResolvedValue(ok(delivery));

    await expect(useCase.execute(delivery.id)).resolves.toEqual(ok(delivery));
  });

  it('returns NOT_FOUND when it does not exist', async () => {
    const { repository, useCase } = setup();
    repository.findById.mockResolvedValue(ok(null));

    await expect(useCase.execute('missing')).resolves.toEqual(err(notFound('Delivery', 'missing')));
  });

  it('propagates infrastructure errors', async () => {
    const { repository, useCase } = setup();
    const failure = err(infrastructureError('db down'));
    repository.findById.mockResolvedValue(failure);

    await expect(useCase.execute('delivery-1')).resolves.toEqual(failure);
  });
});
