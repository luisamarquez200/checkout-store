import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Select } from './select';

const OPTIONS = [
  { value: '01', label: '01' },
  { value: '02', label: '02' },
];

describe('Select', () => {
  it('lets the user pick an option', async () => {
    const onChange = jest.fn();
    render(<Select label="Mes" options={OPTIONS} onChange={onChange} />);

    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Mes' }), '02');

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('combobox')).toHaveValue('02');
  });

  it('shows its error', () => {
    render(<Select id="month" label="Mes" options={OPTIONS} error="Requerido" />);

    expect(screen.getByRole('combobox')).toBeInvalid();
    expect(screen.getByRole('combobox')).toHaveAccessibleDescription('Requerido');
  });
});
