import { type InvalidInputError, invalidInput } from '@shared/domain-error';
import { err, ok, type Result } from '@shared/result';

const REFERENCE_PREFIX = 'CS';
const REFERENCE_PATTERN = /^[A-Z0-9-]{1,255}$/;
const RANDOM_PART_PATTERN = /^[0-9A-F]{8}$/;

/** Unique payment reference shared with the gateway, e.g. `CS-MIKX2Z1A-9F3A01BC`. */
export class TransactionReference {
  private constructor(readonly value: string) {
    Object.freeze(this);
  }

  static create(value: string): Result<TransactionReference, InvalidInputError> {
    return REFERENCE_PATTERN.test(value)
      ? ok(new TransactionReference(value))
      : err(invalidInput(['reference has an invalid format']));
  }

  /** Builds a reference from the creation time and 8 random hex characters. */
  static generate(now: Date, randomHex: string): Result<TransactionReference, InvalidInputError> {
    const random = randomHex.toUpperCase();
    if (!RANDOM_PART_PATTERN.test(random)) {
      return err(invalidInput(['reference random part must have 8 hex characters']));
    }
    const time = now.getTime().toString(36).toUpperCase();
    return TransactionReference.create(`${REFERENCE_PREFIX}-${time}-${random}`);
  }
}
