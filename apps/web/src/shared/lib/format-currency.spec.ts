import { formatCurrency } from './format-currency';

const normalizeSpaces = (value: string) => value.replace(/\s/g, ' ');

describe('formatCurrency', () => {
  it('formats integer cents as Colombian pesos without decimals', () => {
    expect(normalizeSpaces(formatCurrency(34_990_000))).toBe('$ 349.900');
  });

  it('reuses the formatter of a currency', () => {
    expect(formatCurrency(100)).toBe(formatCurrency(100, 'COP'));
  });
});
