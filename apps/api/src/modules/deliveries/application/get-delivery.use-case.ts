import { type InfrastructureError, type NotFoundError, notFound } from '@shared/domain-error';
import { err, ok, type Result } from '@shared/result';
import type { Delivery } from '@modules/deliveries/domain/delivery.entity';
import type { DeliveryRepositoryPort } from '@modules/deliveries/domain/delivery-repository.port';

export class GetDeliveryUseCase {
  constructor(private readonly deliveries: DeliveryRepositoryPort) {}

  async execute(id: string): Promise<Result<Delivery, NotFoundError | InfrastructureError>> {
    const found = await this.deliveries.findById(id);
    if (!found.ok) return found;
    if (!found.value) return err(notFound('Delivery', id));
    return ok(found.value);
  }
}
