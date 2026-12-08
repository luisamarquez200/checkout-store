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

  it('introduces the catalog and counts its products', async () => {
    renderPage(new FakeProductsApi([aProduct().build(), aProduct().withId('p-2').build()]));

    expect(
      screen.getByRole('heading', { level: 1, name: 'Tecnología para tu día a día' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Envío a todo Colombia · Paga con tarjeta de forma segura'),
    ).toBeInTheDocument();
    expect(await screen.findByText('2 productos')).toBeInTheDocument();
  });

  it('counts a single product in singular', async () => {
    renderPage(new FakeProductsApi([aProduct().build()]));

    expect(await screen.findByText('1 producto')).toBeInTheDocument();
  });

  it('buys the chosen quantity of a product', async () => {
    const user = userEvent.setup();
    const { onBuy } = renderPage(new FakeProductsApi([aProduct().withStock(5).build()]));

    await user.click(await screen.findByRole('button', { name: 'Agregar una unidad' }));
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
