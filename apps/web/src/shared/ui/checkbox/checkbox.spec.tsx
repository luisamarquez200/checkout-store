import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Checkbox } from './checkbox';

describe('Checkbox', () => {
  it('toggles through its label', async () => {
    const onChange = jest.fn();
    render(<Checkbox label="Acepto los términos" onChange={onChange} />);

    await userEvent.click(screen.getByText('Acepto los términos'));

    expect(screen.getByRole('checkbox', { name: 'Acepto los términos' })).toBeChecked();
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('shows its error', () => {
    render(<Checkbox id="terms" label="Acepto" error="Debes aceptar" />);

    expect(screen.getByRole('checkbox')).toBeInvalid();
    expect(screen.getByRole('checkbox')).toHaveAccessibleDescription('Debes aceptar');
  });
});
