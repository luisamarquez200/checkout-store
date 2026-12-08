import { render, screen } from '@testing-library/react';
import { PriceTag } from './price-tag';

describe('PriceTag', () => {
  it('shows integer cents as pesos and keeps the raw value', () => {
    render(<PriceTag amountInCents={500_000} size="lg" />);

    const price = screen.getByText(/5\.000/);
    expect(price).toHaveAttribute('value', '500000');
  });

  it('accepts another currency', () => {
    render(<PriceTag amountInCents={1_000} currency="USD" />);

    expect(screen.getByText(/10/)).toHaveAttribute('value', '1000');
  });
});
