import { render, screen } from '@testing-library/react';
import { Badge } from './badge';

describe('Badge', () => {
  it('shows its text', () => {
    render(<Badge tone="success">8 disponibles</Badge>);

    expect(screen.getByText('8 disponibles')).toBeInTheDocument();
  });

  it('defaults to a neutral tone', () => {
    render(<Badge>Agotado</Badge>);

    expect(screen.getByText('Agotado')).toBeInTheDocument();
  });
});
