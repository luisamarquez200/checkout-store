import { formatExpiry, isExpired, parseExpiry, toGatewayExpiry } from './card-expiry';

const NOW = new Date('2026-12-06T12:00:00');

describe('card expiry', () => {
  it.each([
    ['0', '0'],
    ['08', '08'],
    ['082', '08/2'],
    ['08/28', '08/28'],
    ['08289', '08/28'],
  ])('formats %p as %p', (input, expected) => {
    expect(formatExpiry(input)).toBe(expected);
  });

  it('parses MM/YY into a full year', () => {
    expect(parseExpiry(' 08/28 ')).toEqual({ month: 8, year: 2028 });
  });

  it.each(['13/28', '00/28', '8/28', '0828', ''])('rejects %p', (value) => {
    expect(parseExpiry(value)).toBeNull();
  });

  it('is valid through the last day of the expiry month', () => {
    expect(isExpired({ month: 12, year: 2026 }, NOW)).toBe(false);
    expect(isExpired({ month: 11, year: 2026 }, NOW)).toBe(true);
    expect(isExpired({ month: 1, year: 2027 }, NOW)).toBe(false);
    expect(isExpired({ month: 12, year: 2025 }, NOW)).toBe(true);
  });

  it('gives the gateway two-digit month and year', () => {
    expect(toGatewayExpiry({ month: 8, year: 2028 })).toEqual({ month: '08', year: '28' });
  });
});
