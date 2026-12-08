import type { InvalidInputError } from '@shared/domain-error';
import type { Result } from '@shared/result';
import type { TransactionReference } from './transaction-reference.value-object';

export interface ReferenceGenerator {
  generate(): Result<TransactionReference, InvalidInputError>;
}
