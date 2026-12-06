import { screen } from '@testing-library/react';
import { aProduct } from '@test/builders/product.builder';
import { FakeProductsApi } from '@test/fakes/fake-products-api';
import { renderWithStore } from '@test/support/render-with-store';
import { App } from './app';

describe('App', () => {
  it('shows the store name and the catalog', async () => {
    const productsApi = new FakeProductsApi([aProduct().withName('Teclado mecánico').build()]);

    renderWithStore(<App />, { services: { productsApi } });

    expect(screen.getByText('Checkout Store')).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Teclado mecánico' })).toBeInTheDocument();
  });
});
