import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpErrorKind } from '@/shared/lib/http-client';
import { err, ok } from '@/shared/lib/result';
import type { CheckoutOrder } from '@/features/checkout/domain/checkout-order';
import { CheckoutStep } from '@/features/checkout/domain/checkout-step';
import { ACCEPTANCE_TOKENS } from '@test/builders/checkout.builder';
import { aProduct, PRODUCT_ID } from '@test/builders/product.builder';
import { checkoutAtSummary, productsLoaded } from '@test/builders/state.builder';
import { FakeCheckoutApi } from '@test/fakes/fake-checkout-api';
import { renderWithStore } from '@test/support/render-with-store';
import { SummaryStep } from './summary-step';

const PRODUCT = aProduct().withName('Reloj').withPriceInCents(10_000_000).build();

const renderStep = ({
  checkoutApi = new FakeCheckoutApi(),
  products = [PRODUCT],
  isPaying = false,
  payError,
}: {
  checkoutApi?: FakeCheckoutApi;
  products?: (typeof PRODUCT)[];
  isPaying?: boolean;
  payError?: string;
} = {}) => {
  const onPay = jest.fn<undefined, [CheckoutOrder]>();
  const view = renderWithStore(
    <SummaryStep onPay={onPay} isPaying={isPaying} payError={payError} />,
    {
      services: { checkoutApi },
      preloadedState: {
        products: productsLoaded(products),
        checkout: checkoutAtSummary(PRODUCT_ID, 2),
      },
    },
  );
  return { ...view, onPay };
};

const payButton = () => screen.getByRole('button', { name: /^pagar/i });

describe('SummaryStep', () => {
  it('shows the amounts, the card and the delivery address', async () => {
    renderStep();

    expect(await screen.findByRole('dialog', { name: 'Resumen de tu compra' })).toBeInTheDocument();
    expect(screen.getByText('Reloj × 2')).toBeInTheDocument();
    expect(payButton()).toHaveTextContent(/213\.000/);
    expect(screen.getByText('VISA terminada en 4242')).toBeInTheDocument();
    expect(screen.getByText(/Calle 10 # 20-30/)).toBeInTheDocument();
  });

  it('explains why paying is disabled until both consents are given', async () => {
    const user = userEvent.setup();
    renderStep();

    await user.click(await screen.findByRole('checkbox', { name: /términos y condiciones/ }));
    expect(payButton()).toHaveAccessibleDescription('Acepta los términos para continuar');

    await user.click(screen.getByRole('checkbox', { name: /datos personales/ }));
    expect(payButton()).not.toHaveAccessibleDescription();
    expect(screen.queryByText('Acepta los términos para continuar')).not.toBeInTheDocument();
  });

  it('pays only after both consents are given', async () => {
    const user = userEvent.setup();
    const { onPay } = renderStep();

    await user.click(await screen.findByRole('checkbox', { name: /términos y condiciones/ }));
    expect(payButton()).toBeDisabled();
    await user.click(screen.getByRole('checkbox', { name: /datos personales/ }));
    await user.click(payButton());

    expect(onPay).toHaveBeenCalledTimes(1);
    expect(onPay.mock.calls[0]?.[0]).toMatchObject({
      productId: PRODUCT_ID,
      quantity: 2,
      payment: { acceptanceToken: ACCEPTANCE_TOKENS.endUserPolicy.token },
    });
  });

  it('links the contracts in a new tab', async () => {
    renderStep();

    const link = await screen.findByRole('link', { name: /términos y condiciones/ });
    expect(link).toHaveAttribute('href', ACCEPTANCE_TOKENS.endUserPolicy.permalink);
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('offers a retry when the contracts cannot be loaded', async () => {
    const user = userEvent.setup();
    const checkoutApi = new FakeCheckoutApi().answerWith(
      err({ kind: HttpErrorKind.NETWORK, messages: [] }),
    );
    renderStep({ checkoutApi });

    expect(await screen.findByRole('alert')).toHaveTextContent(/condiciones de pago/);

    checkoutApi.answerWith(ok(ACCEPTANCE_TOKENS));
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByRole('checkbox', { name: /términos/ })).toBeInTheDocument();
  });

  it('locks the summary while paying and shows a payment error', async () => {
    renderStep({ isPaying: true, payError: 'No pudimos procesar el pago' });

    await screen.findByRole('checkbox', { name: /términos/ });
    expect(screen.getByRole('button', { name: 'Editar pago' })).toBeDisabled();
    expect(screen.getByRole('alert')).toHaveTextContent('No pudimos procesar el pago');
  });

  it('goes back to the payment form to edit it', async () => {
    const user = userEvent.setup();
    const { store } = renderStep();

    await user.click(await screen.findByRole('button', { name: 'Editar pago' }));

    expect(store.getState().checkout.step).toBe(CheckoutStep.PAYMENT);
  });

  it('waits for the product before showing anything', () => {
    renderStep({ products: [] });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
