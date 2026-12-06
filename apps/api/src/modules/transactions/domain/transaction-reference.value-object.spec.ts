import { invalidInput } from '@shared/domain-error';
import { err } from '@shared/result';
import { NOW } from '@test/support/time';
import { unwrap } from '@test/support/unwrap';
import { TransactionReference } from './transaction-reference.value-object';

describe('TransactionReference', () => {
  it('accepts upper-case alphanumeric references with dashes', () => {
    expect(unwrap(TransactionReference.create('CS-ABC-123')).value).toBe('CS-ABC-123');
  });

  it.each(['', 'cs-lower', 'CS REF', 'X'.repeat(256)])('rejects %p', (value) => {
    expect(TransactionReference.create(value)).toEqual(
      err(invalidInput(['reference has an invalid format'])),
    );
  });

  it('generates a reference from the time and a random part', () => {
    const reference = unwrap(TransactionReference.generate(NOW, '9f3a01bc'));

    expect(reference.value).toBe(`CS-${NOW.getTime().toString(36).toUpperCase()}-9F3A01BC`);
  });

  it('rejects a random part that is not 8 hex characters', () => {
    expect(TransactionReference.generate(NOW, 'xyz')).toEqual(
      err(invalidInput(['reference random part must have 8 hex characters'])),
    );
  });
});
