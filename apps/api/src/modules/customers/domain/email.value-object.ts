import { type InvalidInputError, invalidInput } from '@shared/domain-error';
import { err, ok, type Result } from '@shared/result';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_EMAIL_LENGTH = 254;

/** Trimmed, lower-cased email: two spellings of the same address are the same customer. */
export class Email {
  private constructor(readonly value: string) {
    Object.freeze(this);
  }

  static create(raw: unknown): Result<Email, InvalidInputError> {
    const value = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
    if (value.length > MAX_EMAIL_LENGTH || !EMAIL_PATTERN.test(value)) {
      return err(invalidInput(['email has an invalid format']));
    }
    return ok(new Email(value));
  }
}
