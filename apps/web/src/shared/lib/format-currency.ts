const CENTS_PER_UNIT = 100;
const formatters = new Map<string, Intl.NumberFormat>();

const formatterFor = (currency: string): Intl.NumberFormat => {
  const cached = formatters.get(currency);
  if (cached) return cached;
  const formatter = new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  });
  formatters.set(currency, formatter);
  return formatter;
};

/** Amounts travel as integer cents; only the UI turns them into money. */
export const formatCurrency = (amountInCents: number, currency = 'COP'): string =>
  formatterFor(currency).format(amountInCents / CENTS_PER_UNIT);
