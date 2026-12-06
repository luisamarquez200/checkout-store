import { invalidInput } from './domain-error';
import { err, ok } from './result';
import {
  toFieldValidation,
  validateIntegerInRange,
  validatePattern,
  validateText,
} from './validation';

describe('validation helpers', () => {
  describe('validateText', () => {
    const rule = { min: 2, max: 5 };

    it('returns the trimmed text when the length is valid', () => {
      expect(validateText('name', '  abc ', rule)).toEqual(ok('abc'));
    });

    it('rejects non string values', () => {
      expect(validateText('name', 42, rule)).toEqual(err(['name is required']));
    });

    it.each(['a', 'abcdef'])('rejects "%s" for its length', (value) => {
      expect(validateText('name', value, rule)).toEqual(
        err(['name must have between 2 and 5 characters']),
      );
    });
  });

  describe('validatePattern', () => {
    it('returns the trimmed value when it matches', () => {
      expect(validatePattern('code', ' 1234 ', /^\d{4}$/)).toEqual(ok('1234'));
    });

    it.each([undefined, 'abcd'])('rejects %p', (value) => {
      expect(validatePattern('code', value, /^\d{4}$/)).toEqual(
        err(['code has an invalid format']),
      );
    });
  });

  describe('validateIntegerInRange', () => {
    const rule = { min: 1, max: 3 };

    it('accepts an integer inside the range', () => {
      expect(validateIntegerInRange('qty', 2, rule)).toEqual(ok(2));
    });

    it.each(['2', 1.5, 0, 4])('rejects %p', (value) => {
      expect(validateIntegerInRange('qty', value, rule)).toEqual(
        err(['qty must be an integer between 1 and 3']),
      );
    });
  });

  describe('toFieldValidation', () => {
    it('keeps a success', () => {
      expect(toFieldValidation(ok(1))).toEqual(ok(1));
    });

    it('unwraps the details of an invalid input error', () => {
      expect(toFieldValidation(err(invalidInput(['a', 'b'])))).toEqual(err(['a', 'b']));
    });
  });
});
