import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Backdrop } from './backdrop';

describe('Backdrop', () => {
  it('renders nothing while closed', () => {
    render(
      <Backdrop open={false} title="Resumen">
        <p>Total</p>
      </Backdrop>,
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('shows its front layer as a focused, labelled dialog', async () => {
    render(
      <Backdrop open title="Resumen">
        <button type="button">Pagar</button>
      </Backdrop>,
    );

    expect(screen.getByRole('dialog', { name: 'Resumen' })).toHaveFocus();

    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Pagar' })).toHaveFocus();
  });

  it('closes on Escape when it is dismissible', async () => {
    const onClose = jest.fn();
    render(
      <Backdrop open title="Resumen" onClose={onClose}>
        <p>Total</p>
      </Backdrop>,
    );

    await userEvent.keyboard('{Escape}');

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('keeps focus on the layer when it has nothing focusable', async () => {
    render(
      <Backdrop open title="Procesando">
        <p>Espera</p>
      </Backdrop>,
    );

    await userEvent.tab();
    await userEvent.keyboard('{Escape}');

    expect(screen.getByRole('dialog', { name: 'Procesando' })).toHaveFocus();
  });
});
