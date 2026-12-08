import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button } from './button';

describe('Button', () => {
  it('is a non-submitting button that reports clicks', async () => {
    const onClick = jest.fn();
    render(<Button onClick={onClick}>Pagar</Button>);

    await userEvent.click(screen.getByRole('button', { name: 'Pagar' }));

    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button')).toHaveAttribute('type', 'button');
  });

  it('blocks clicks and reports busy while loading', async () => {
    const onClick = jest.fn();
    render(
      <Button loading onClick={onClick}>
        Pagar
      </Button>,
    );

    const button = screen.getByRole('button', { name: 'Pagar' });
    await userEvent.click(button);

    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(onClick).not.toHaveBeenCalled();
  });

  it('can be disabled without being busy', () => {
    render(
      <Button variant="ghost" fullWidth disabled>
        Volver
      </Button>,
    );

    expect(screen.getByRole('button', { name: 'Volver' })).toBeDisabled();
    expect(screen.getByRole('button')).not.toHaveAttribute('aria-busy');
  });

  it('shows a decorative icon before the label', () => {
    render(
      <Button aria-label="Pagar con tarjeta de crédito" leftIcon={<svg data-testid="icon" />}>
        Pagar con tarjeta
      </Button>,
    );

    const button = screen.getByRole('button', { name: 'Pagar con tarjeta de crédito' });
    expect(button).toHaveTextContent('Pagar con tarjeta');
    expect(screen.getByTestId('icon').parentElement).toHaveAttribute('aria-hidden', 'true');
  });
});
