import { type InvalidInputError, invalidInput } from '@shared/domain-error';
import { combine, err, ok, type Result } from '@shared/result';
import { toFieldValidation, validatePattern, validateText } from '@shared/validation';
import { Email } from './email.value-object';

export interface CustomerInput {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  createdAt: Date;
}

const PHONE_PATTERN = /^\+?\d{7,15}$/;

/** Contact data only: card data never belongs to a customer. */
export class Customer {
  readonly id: string;
  readonly fullName: string;
  readonly email: Email;
  readonly phone: string;
  readonly createdAt: Date;

  private constructor(props: Omit<CustomerInput, 'email'> & { email: Email }) {
    this.id = props.id;
    this.fullName = props.fullName;
    this.email = props.email;
    this.phone = props.phone;
    this.createdAt = props.createdAt;
    Object.freeze(this);
  }

  static create(input: CustomerInput): Result<Customer, InvalidInputError> {
    const validated = combine([
      validateText('fullName', input.fullName, { min: 3, max: 100 }),
      toFieldValidation(Email.create(input.email)),
      validatePattern('phone', input.phone, PHONE_PATTERN),
    ]);
    if (!validated.ok) return err(invalidInput(validated.error));

    const [fullName, email, phone] = validated.value;
    return ok(new Customer({ id: input.id, fullName, email, phone, createdAt: input.createdAt }));
  }
}
