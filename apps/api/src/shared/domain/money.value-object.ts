import { type InvalidInputError, invalidInput } from '@shared/domain-error';
import { err, ok, type Result } from '@shared/result';
import type { Quantity } from './quantity.value-object';

export const Currency = { COP: 'COP' } as const;
export type Currency = (typeof Currency)[keyof typeof Currency];

const isValidAmount = (amountInCents: number): boolean =>
  Number.isSafeInteger(amountInCents) && amountInCents >= 0;

/** Non-negative integer amount in cents: money never uses floating point. */
export class Money {
  private constructor(
    readonly amountInCents: number,
    readonly currency: Currency,
  ) {
    Object.freeze(this);
  }

  static create(
    amountInCents: number,
    currency: Currency = Currency.COP,
  ): Result<Money, InvalidInputError> {
    if (!isValidAmount(amountInCents)) {
      return err(invalidInput(['amount must be a non-negative integer in cents']));
    }
    return ok(new Money(amountInCents, currency));
  }

  add(other: Money): Result<Money, InvalidInputError> {
    if (other.currency !== this.currency) return err(invalidInput(['currencies do not match']));
    return Money.create(this.amountInCents + other.amountInCents, this.currency);
  }

  multiply(quantity: Quantity): Result<Money, InvalidInputError> {
    return Money.create(this.amountInCents * quantity.value, this.currency);
  }

  equals(other: Money): boolean {
    return this.amountInCents === other.amountInCents && this.currency === other.currency;
  }
}
