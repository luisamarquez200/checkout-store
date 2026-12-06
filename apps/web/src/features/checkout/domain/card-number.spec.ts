import { digitsOnly, formatCardNumber, lastFourOf, passesLuhn } from './card-number';

describe('card number', () => {
  it.each(['4242424242424242', '5555555555554444', '4111111111111111', '2223003122003222'])(
    'accepts %s by Luhn',
    (digits) => {
      expect(passesLuhn(digits)).toBe(true);
    },
  );

  it.each(['4242424242424241', '1234567812345678', '', '4242-4242'])(
    'rejects %p by Luhn',
    (value) => {
      expect(passesLuhn(value)).toBe(false);
    },
  );

  it('groups digits by four and drops everything else', () => {
    expect(formatCardNumber('4242-4242 4242x4242')).toBe('4242 4242 4242 4242');
    expect(formatCardNumber('42424')).toBe('4242 4');
  });

  it('caps the number at 19 digits', () => {
    expect(digitsOnly(formatCardNumber('1'.repeat(25)))).toHaveLength(19);
  });

  it('keeps only the last four digits', () => {
    expect(lastFourOf('4242 4242 4242 1234')).toBe('1234');
  });
});
