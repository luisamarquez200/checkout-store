import { infrastructureError, notFound } from '@shared/domain-error';
import { err, ok } from '@shared/result';
import { aDelivery } from '@test/builders/delivery.builder';
import { InMemoryDeliveryRepository } from '@test/fakes/in-memory-delivery.repository';
import { GetDeliveryUseCase } from './get-delivery.use-case';

describe('GetDeliveryUseCase', () => {
  const delivery = aDelivery().build();
  const setup = () => {
    const deliveries = new InMemoryDeliveryRepository([delivery]);
    return { deliveries, useCase: new GetDeliveryUseCase(deliveries) };
  };

  it('returns the delivery when it exists', async () => {
    const { useCase } = setup();

    await expect(useCase.execute(delivery.id)).resolves.toEqual(ok(delivery));
  });

  it('returns NOT_FOUND when it does not exist', async () => {
    const { useCase } = setup();

    await expect(useCase.execute('missing')).resolves.toEqual(err(notFound('Delivery', 'missing')));
  });

  it('propagates infrastructure errors', async () => {
    const { deliveries, useCase } = setup();
    jest.spyOn(deliveries, 'findById').mockResolvedValueOnce(err(infrastructureError('down')));

    await expect(useCase.execute(delivery.id)).resolves.toEqual(err(infrastructureError('down')));
  });
});
