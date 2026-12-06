import { render, screen } from '@testing-library/react';
import { Stepper } from './stepper';

describe('Stepper', () => {
  it('marks the current step for assistive technology', () => {
    render(<Stepper label="Progreso" steps={['Producto', 'Pago', 'Resumen']} current={1} />);

    expect(screen.getByRole('navigation', { name: 'Progreso' })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    expect(screen.getByText('Pago').closest('li')).toHaveAttribute('aria-current', 'step');
    expect(screen.getByText('Producto').closest('li')).not.toHaveAttribute('aria-current');
  });
});
