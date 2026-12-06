import { type InvalidInputError, invalidInput } from '@shared/domain-error';
import type { Money } from '@shared/domain/money.value-object';
import type { Quantity } from '@shared/domain/quantity.value-object';
import { combine, err, ok, type Result } from '@shared/result';
import { validateIntegerInRange, validateText } from '@shared/validation';

export interface ProductProps {
  id: string;
  name: string;
  description: string;
  price: Money;
  stock: number;
  imageUrl: string;
}

const MAX_STOCK = 1_000_000;

export class Product {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly price: Money;
  readonly stock: number;
  readonly imageUrl: string;

  private constructor(props: ProductProps) {
    this.id = props.id;
    this.name = props.name;
    this.description = props.description;
    this.price = props.price;
    this.stock = props.stock;
    this.imageUrl = props.imageUrl;
    Object.freeze(this);
  }

  static create(props: ProductProps): Result<Product, InvalidInputError> {
    const validated = combine([
      validateText('id', props.id, { min: 1, max: 100 }),
      validateText('name', props.name, { min: 1, max: 200 }),
      validateText('description', props.description, { min: 0, max: 2000 }),
      validateIntegerInRange('stock', props.stock, { min: 0, max: MAX_STOCK }),
      validateText('imageUrl', props.imageUrl, { min: 1, max: 500 }),
    ]);
    if (!validated.ok) return err(invalidInput(validated.error));
    return ok(new Product(props));
  }

  hasStockFor(quantity: Quantity): boolean {
    return this.stock >= quantity.value;
  }
}
