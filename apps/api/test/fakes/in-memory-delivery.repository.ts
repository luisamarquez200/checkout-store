import type { Delivery } from '@modules/deliveries/domain/delivery.entity';
import type { DeliveryRepositoryPort } from '@modules/deliveries/domain/delivery-repository.port';
import type { InfrastructureError } from '@shared/domain-error';
import { ok, type Result } from '@shared/result';

export class InMemoryDeliveryRepository implements DeliveryRepositoryPort {
  private readonly deliveries = new Map<string, Delivery>();

  constructor(deliveries: Delivery[] = []) {
    deliveries.forEach((delivery) => this.deliveries.set(delivery.id, delivery));
  }

  findById(id: string): Promise<Result<Delivery | null, InfrastructureError>> {
    return Promise.resolve(ok(this.deliveries.get(id) ?? null));
  }

  add(delivery: Delivery): void {
    this.deliveries.set(delivery.id, delivery);
  }

  all(): Delivery[] {
    return [...this.deliveries.values()];
  }
}
