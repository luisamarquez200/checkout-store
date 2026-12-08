import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ok } from '@/shared/lib/result';
import { TransactionStatus } from '@/features/transaction/domain/transaction';
import {
  MAX_POLL_ATTEMPTS,
  POLL_INTERVAL_MS,
} from '@/features/transaction/hooks/use-transaction-polling';
import { initialTransactionState } from '@/features/transaction/store/transaction.slice';
import { aProduct } from '@test/builders/product.builder';
import { checkoutAtSummary, productsLoaded } from '@test/builders/state.builder';
import { aTransaction } from '@test/builders/transaction.builder';
import { FakeTransactionsApi } from '@test/fakes/fake-transactions-api';
import { renderWithStore } from '@test/support/render-with-store';
import { ResultPage } from './result-page';

const renderPage = (
  transaction = aTransaction().build(),
  transactionsApi = new FakeTransactionsApi(),
  attempts = 0,
) => {
  const onFinish = jest.fn();
  const view = renderWithStore(<ResultPage onFinish={onFinish} />, {
    services: { transactionsApi },
    preloadedState: {
      transaction: {
        ...initialTransactionState,
        current: transaction,
        polling: { ...initialTransactionState.polling, attempts },
      },
    },
  });
  return { ...view, onFinish, transactionsApi };
};

const advanceTimers = (ms: number) => {
  jest.advanceTimersByTime(ms);
};

const nextPoll = () =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(POLL_INTERVAL_MS);
  });

describe('ResultPage', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('shows an approved payment with its reference and total', () => {
    renderPage(aTransaction().withStatus(TransactionStatus.APPROVED).build());

    const title = screen.getByRole('heading', { name: '¡Pago aprobado!' });
    expect(title).toHaveFocus();
    expect(screen.getByText('CS-MIKX2Z1A-9F3A01BC')).toBeInTheDocument();
    expect(screen.getByText('•••• 4242')).toBeInTheDocument();
    expect(screen.getByText(/362\.900/)).toBeInTheDocument();
  });

  it('recaps the purchased product, its quantity and the delivery address', () => {
    const transaction = aTransaction().withStatus(TransactionStatus.APPROVED).build();
    const product = aProduct().withName('Teclado mecánico').build();
    renderWithStore(<ResultPage onFinish={jest.fn()} />, {
      preloadedState: {
        products: productsLoaded([{ ...product, id: transaction.productId }]),
        checkout: checkoutAtSummary(transaction.productId, transaction.quantity),
        transaction: { ...initialTransactionState, current: transaction },
      },
    });

    expect(screen.getByText('Teclado mecánico')).toBeInTheDocument();
    expect(screen.getByText(`Cantidad: ${String(transaction.quantity)}`)).toBeInTheDocument();
    expect(screen.getByText(/Calle 10 # 20-30/)).toBeInTheDocument();
  });

  it.each([
    [TransactionStatus.DECLINED, 'Pago rechazado'],
    [TransactionStatus.VOIDED, 'Pago anulado'],
    [TransactionStatus.ERROR, 'No pudimos procesar el pago'],
  ])('explains a %s payment', (status, title) => {
    renderPage(aTransaction().withStatus(status).build());

    expect(screen.getByRole('heading', { name: title })).toBeInTheDocument();
  });

  it('warns when the product ran out while paying', () => {
    renderPage(aTransaction().outOfStock().build());

    expect(screen.getByRole('alert')).toHaveTextContent(/se agotó/);
  });

  it('polls a pending payment until it is final', async () => {
    const transactionsApi = new FakeTransactionsApi().answerGetWith(
      ok(aTransaction().build()),
      ok(aTransaction().withStatus(TransactionStatus.APPROVED).build()),
    );
    renderPage(aTransaction().build(), transactionsApi);
    expect(
      screen.getByRole('heading', { name: 'Estamos confirmando tu pago' }),
    ).toBeInTheDocument();

    await nextPoll();
    await nextPoll();
    await nextPoll();

    expect(screen.getByRole('heading', { name: '¡Pago aprobado!' })).toBeInTheDocument();
    expect(transactionsApi.polledIds).toHaveLength(2);
  });

  it('stops polling after the last attempt and lets the shopper check again', async () => {
    const user = userEvent.setup({ advanceTimers });
    const { transactionsApi } = renderPage(
      aTransaction().build(),
      new FakeTransactionsApi(),
      MAX_POLL_ATTEMPTS,
    );

    await nextPoll();
    expect(transactionsApi.polledIds).toHaveLength(0);
    expect(screen.getByText(/sigue en proceso/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Consultar de nuevo' }));
    await nextPoll();

    expect(transactionsApi.polledIds).toHaveLength(1);
  });

  it('goes back to the store', async () => {
    const user = userEvent.setup({ advanceTimers });
    const { onFinish } = renderPage(aTransaction().withStatus(TransactionStatus.DECLINED).build());

    await user.click(screen.getByRole('button', { name: 'Volver a la tienda' }));

    expect(onFinish).toHaveBeenCalledTimes(1);
  });

  it('renders nothing without a transaction', () => {
    const { container } = renderWithStore(<ResultPage onFinish={jest.fn()} />);

    expect(container).toBeEmptyDOMElement();
  });
});
