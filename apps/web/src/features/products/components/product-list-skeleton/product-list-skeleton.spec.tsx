import { render, screen } from '@testing-library/react';
import { ProductListSkeleton } from './product-list-skeleton';

describe('ProductListSkeleton', () => {
  it('announces that products are loading', () => {
    render(<ProductListSkeleton label="Cargando productos" count={3} />);

    expect(screen.getByRole('status', { name: 'Cargando productos' })).toBeInTheDocument();
  });
});
