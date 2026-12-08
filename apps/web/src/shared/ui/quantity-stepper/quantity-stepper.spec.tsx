import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QuantityStepper } from './quantity-stepper';

const renderStepper = (value: number, max = 3) => {
  const onChange = jest.fn<undefined, [number]>();
  render(
    <QuantityStepper
      label="Cantidad"
      value={value}
      max={max}
      onChange={onChange}
      decrementLabel="Quitar una unidad"
      incrementLabel="Agregar una unidad"
    />,
  );
  return { onChange };
};

const decrement = () => screen.getByRole('button', { name: 'Quitar una unidad' });
const increment = () => screen.getByRole('button', { name: 'Agregar una unidad' });

describe('QuantityStepper', () => {
  it('shows the value inside a labelled group and announces changes', () => {
    renderStepper(2);

    expect(screen.getByRole('group', { name: 'Cantidad' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('2');
    expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite');
  });

  it('adds and removes one unit', async () => {
    const user = userEvent.setup();
    const { onChange } = renderStepper(2);

    await user.click(increment());
    await user.click(decrement());

    expect(onChange.mock.calls).toEqual([[3], [1]]);
  });

  it('cannot go below the minimum', () => {
    renderStepper(1);

    expect(decrement()).toBeDisabled();
    expect(increment()).toBeEnabled();
  });

  it('cannot go above the maximum', () => {
    renderStepper(3, 3);

    expect(increment()).toBeDisabled();
    expect(decrement()).toBeEnabled();
  });
});
