import type { InfrastructureError } from '../../../shared/domain-error';
import type { Result } from '../../../shared/result';
import type { Delivery } from './delivery';

export interface DeliveryRepositoryPort {
  findById(id: string): Promise<Result<Delivery | null, InfrastructureError>>;
  save(delivery: Delivery): Promise<Result<Delivery, InfrastructureError>>;
}
