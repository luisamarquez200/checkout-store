import { render, screen } from '@testing-library/react';
import { Spinner } from './spinner';

describe('Spinner', () => {
  it('announces its label as a status', () => {
    render(<Spinner label="Cargando productos" />);

    expect(screen.getByRole('status')).toHaveTextContent('Cargando productos');
  });

  it('stays silent without a label', () => {
    render(<Spinner size="sm" />);

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
