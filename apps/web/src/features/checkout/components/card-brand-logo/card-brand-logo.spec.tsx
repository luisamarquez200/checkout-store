import { render, screen } from '@testing-library/react';
import { CardBrandLogo } from './card-brand-logo';

describe('CardBrandLogo', () => {
  it.each([
    ['VISA', 'VISA'],
    ['MASTERCARD', 'MasterCard'],
  ] as const)('names the %s logo', (brand, name) => {
    render(<CardBrandLogo brand={brand} />);

    expect(screen.getByRole('img', { name })).toBeInTheDocument();
  });
});
