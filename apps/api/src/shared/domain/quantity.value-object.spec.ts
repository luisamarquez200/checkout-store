import { invalidInput } from '@shared/domain-error';
import { err } from '@shared/result';
import { unwrap } from '@test/support/unwrap';
import { MAX_QUANTITY, MIN_QUANTITY, Quantity } from './quantity.value-object';

describe('Quantity', () => {
  it.each([MIN_QUANTITY, 7, MAX_QUANTITY])('accepts %p units', (value) => {
    expect(unwrap(Quantity.create(value)).value).toBe(value);
  });

  it.each([0, MAX_QUANTITY + 1, 1.5, '2', undefined])('rejects %p', (value) => {
    expect(Quantity.create(value)).toEqual(
      err(invalidInput(['quantity must be an integer between 1 and 100'])),
    );
  });
});
