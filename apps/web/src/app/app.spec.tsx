import { screen } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { HttpErrorKind } from '@/shared/lib/http-client';
import { err, ok } from '@/shared/lib/result';
import { TransactionStatus } from '@/features/transaction';
import { aProduct } from '@test/builders/product.builder';
import { aTransaction } from '@test/builders/transaction.builder';
import { FakeProductsApi } from '@test/fakes/fake-products-api';
import { FakeTransactionsApi } from '@test/fakes/fake-transactions-api';
import { renderWithStore } from '@test/support/render-with-store';
import { App } from './app';

const PRODUCT = aProduct().withName('Teclado').withStock(5).build();

const renderApp = (transactionsApi = new FakeTransactionsApi()) => {
  const productsApi = new FakeProductsApi([PRODUCT]);
  const view = renderWithStore(<App />, { services: { productsApi, transactionsApi } });
  return { ...view, productsApi, transactionsApi };
};

const type = async (user: UserEvent, name: string, text: string) => {
  await user.type(screen.getByRole('textbox', { name }), text);
};

const fillPaymentForm = async (user: UserEvent) => {
  await type(user, 'Número de tarjeta', '4242424242424242');
  await type(user, 'Nombre en la tarjeta', 'Ana Gómez');
  await type(user, 'Vence (MM/AA)', '1239');
  await type(user, 'CVC', '123');
  await type(user, 'Nombre completo', 'Ana Gómez');
  await type(user, 'Correo electrónico', 'ana@example.com');
  await type(user, 'Celular', '3001234567');
  await type(user, 'Dirección', 'Calle 10 # 20-30');
  await type(user, 'Ciudad', 'Medellín');
  await type(user, 'Departamento', 'Antioquia');
};

const reachSummary = async (user: UserEvent) => {
  await user.click(await screen.findByRole('button', { name: 'Pagar con tarjeta de crédito' }));
  await fillPaymentForm(user);
  await user.click(screen.getByRole('button', { name: 'Continuar' }));
  await user.click(await screen.findByRole('checkbox', { name: /términos/ }));
  await user.click(screen.getByRole('checkbox', { name: /datos personales/ }));
};

describe('App', () => {
  it('shows the store, the secure payment note and the catalog without the progress', async () => {
    renderApp();

    expect(screen.getByText('Checkout Store')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /^Pago 100\s%\sseguro$/ })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Teclado' })).toBeInTheDocument();
    expect(
      screen.queryByRole('navigation', { name: 'Pasos de la compra' }),
    ).not.toBeInTheDocument();
  });

  it('shows the progress once the purchase starts', async () => {
    const user = userEvent.setup();
    renderApp();

    await user.click(await screen.findByRole('button', { name: 'Pagar con tarjeta de crédito' }));

    expect(screen.getByRole('navigation', { name: 'Pasos de la compra' })).toBeInTheDocument();
  });

  it('buys a product and comes back to the updated stock', async () => {
    const user = userEvent.setup();
    const transactionsApi = new FakeTransactionsApi().answerCreateWith(
      ok(aTransaction().withStatus(TransactionStatus.APPROVED).build()),
    );
    const { productsApi } = renderApp(transactionsApi);

    await reachSummary(user);
    await user.click(screen.getByRole('button', { name: /^pagar \$/i }));

    expect(await screen.findByRole('heading', { name: '¡Pago aprobado!' })).toBeInTheDocument();
    expect(transactionsApi.orders[0]?.payment.cardToken).toBe('tok_test_123');
    expect(JSON.stringify(transactionsApi.orders)).not.toContain('4242424242424242');

    productsApi.answerWith(ok([{ ...PRODUCT, stock: 4 }]));
    await user.click(screen.getByRole('button', { name: 'Volver a la tienda' }));

    expect(await screen.findByText('4 disponibles')).toBeInTheDocument();
  });

  it('keeps the summary open with an explanation when the order is refused', async () => {
    const user = userEvent.setup();
    renderApp(
      new FakeTransactionsApi().answerCreateWith(
        err({ kind: HttpErrorKind.HTTP, status: 409, messages: [] }),
      ),
    );

    await reachSummary(user);
    await user.click(screen.getByRole('button', { name: /^pagar \$/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/no hay unidades suficientes/i);
    expect(screen.getByRole('dialog', { name: 'Resumen de tu compra' })).toBeInTheDocument();
  });
});
