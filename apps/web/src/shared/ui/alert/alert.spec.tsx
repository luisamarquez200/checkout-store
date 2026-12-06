import { render, screen } from '@testing-library/react';
import { Alert } from './alert';

describe('Alert', () => {
  it('interrupts with errors', () => {
    render(<Alert tone="danger">No pudimos procesar el pago</Alert>);

    expect(screen.getByRole('alert')).toHaveTextContent('No pudimos procesar el pago');
  });

  it('announces information politely', () => {
    render(<Alert>Estamos confirmando tu pago</Alert>);

    expect(screen.getByRole('status')).toHaveTextContent('Estamos confirmando tu pago');
  });
});
