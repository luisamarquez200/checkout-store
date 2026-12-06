import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { TextField } from './text-field';

describe('TextField', () => {
  it('links the label to the input', async () => {
    const onChange = jest.fn();
    render(<TextField label="Nombre" onChange={onChange} />);

    await userEvent.type(screen.getByLabelText('Nombre'), 'Ana');

    expect(onChange).toHaveBeenCalledTimes(3);
  });

  it('describes the input with its hint and error', () => {
    render(<TextField label="Correo" hint="Te enviaremos el recibo" error="Correo inválido" />);

    const input = screen.getByRole('textbox', { name: 'Correo' });
    expect(input).toBeInvalid();
    expect(input).toHaveAccessibleDescription('Te enviaremos el recibo Correo inválido');
  });

  it('is valid and undescribed without hint or error', () => {
    render(<TextField label="Ciudad" />);

    const input = screen.getByRole('textbox', { name: 'Ciudad' });
    expect(input).not.toHaveAttribute('aria-invalid');
    expect(input).not.toHaveAttribute('aria-describedby');
  });

  it('renders slots and forwards the ref and id', () => {
    const ref = createRef<HTMLInputElement>();
    render(
      <TextField
        ref={ref}
        id="card"
        label="Tarjeta"
        leftSlot={<span>izq</span>}
        rightSlot={<span>VISA</span>}
      />,
    );

    expect(ref.current).toBe(screen.getByLabelText('Tarjeta'));
    expect(ref.current).toHaveAttribute('id', 'card');
    expect(screen.getByText('VISA')).toBeInTheDocument();
    expect(screen.getByText('izq')).toBeInTheDocument();
  });
});
