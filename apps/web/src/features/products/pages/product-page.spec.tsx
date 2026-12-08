import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpErrorKind } from '@/shared/lib/http-client';
import { err, ok } from '@/shared/lib/result';
import { aProduct, PRODUCT_ID } from '@test/builders/product.builder';
import { FakeProductsApi } from '@test/fakes/fake-products-api';
import { renderWithStore } from '@test/support/render-with-store';
import { ProductPage } from './product-page';

const renderPage = (productsApi: FakeProductsApi) => {
  const onBuy = jest.fn();
  renderWithStore(<ProductPage onBuy={onBuy} />, { services: { productsApi } });
  return { onBuy };
};

describe('ProductPage', () => {
  it('shows placeholders and then the products', async () => {
    renderPage(new FakeProductsApi([aProduct().withName('Reloj').build()]));

    expect(screen.getByRole('status', { name: 'Cargando productos' })).toBeInTheDocument();
    expect(await screen.findByRole('article', { name: 'Reloj' })).toBeInTheDocument();
  });

  it('buys the chosen quantity of a product', async () => {
    const user = userEvent.setup();
    const { onBuy } = renderPage(new FakeProductsApi([aProduct().withStock(5).build()]));

    await user.selectOptions(await screen.findByRole('combobox', { name: 'Cantidad' }), '2');
    await user.click(screen.getByRole('button', { name: 'Pagar con tarjeta de crédito' }));

    expect(onBuy).toHaveBeenCalledWith({ productId: PRODUCT_ID, quantity: 2 });
  });

  it('lets the shopper retry when loading fails', async () => {
    const user = userEvent.setup();
    const productsApi = new FakeProductsApi().answerWith(
      err({ kind: HttpErrorKind.NETWORK, messages: [] }),
    );
    renderPage(productsApi);

    expect(await screen.findByRole('alert')).toHaveTextContent(/no pudimos cargar/i);

    productsApi.answerWith(ok([aProduct().withName('Teclado').build()]));
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByRole('article', { name: 'Teclado' })).toBeInTheDocument();
  });

  it('says when there is nothing to sell', async () => {
    renderPage(new FakeProductsApi([]));

    expect(await screen.findByText('No hay productos disponibles por ahora.')).toBeInTheDocument();
  });
});
