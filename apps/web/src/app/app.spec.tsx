import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { aProduct } from '@test/builders/product.builder';
import { FakeProductsApi } from '@test/fakes/fake-products-api';
import { renderWithStore } from '@test/support/render-with-store';
import { App } from './app';

const renderApp = () =>
  renderWithStore(<App />, {
    services: { productsApi: new FakeProductsApi([aProduct().withName('Teclado').build()]) },
  });

describe('App', () => {
  it('shows the store, the progress and the catalog', async () => {
    renderApp();

    expect(screen.getByText('Checkout Store')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Pasos de la compra' })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Teclado' })).toBeInTheDocument();
  });

  it('opens the payment step when buying', async () => {
    const user = userEvent.setup();
    renderApp();

    await user.click(await screen.findByRole('button', { name: 'Pagar con tarjeta' }));

    expect(screen.getByRole('dialog', { name: 'Pago con tarjeta' })).toBeInTheDocument();
    expect(screen.getByText('Pago').closest('li')).toHaveAttribute('aria-current', 'step');
  });
});
