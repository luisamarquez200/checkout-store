import { type InvalidInputError, invalidInput } from '@shared/domain-error';
import { err, ok, type Result } from '@shared/result';

export const MIN_QUANTITY = 1;
export const MAX_QUANTITY = 100;

export class Quantity {
  private constructor(readonly value: number) {
    Object.freeze(this);
  }

  static create(value: unknown): Result<Quantity, InvalidInputError> {
    if (
      typeof value !== 'number' ||
      !Number.isInteger(value) ||
      value < MIN_QUANTITY ||
      value > MAX_QUANTITY
    ) {
      return err(
        invalidInput([`quantity must be an integer between ${MIN_QUANTITY} and ${MAX_QUANTITY}`]),
      );
    }
    return ok(new Quantity(value));
  }
}
