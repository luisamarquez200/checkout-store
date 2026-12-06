import { screen } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { HttpErrorKind } from '@/shared/lib/http-client';
import { err } from '@/shared/lib/result';
import { CheckoutStep } from '@/features/checkout/domain/checkout-step';
import { aDelivery } from '@test/builders/checkout.builder';
import { checkoutAt } from '@test/builders/state.builder';
import { FakeCardTokenizer } from '@test/fakes/fake-card-tokenizer';
import { renderWithStore } from '@test/support/render-with-store';
import { PaymentStep } from './payment-step';

const SELECTION = { productId: 'p-1', quantity: 1 };

const renderStep = (cardTokenizer = new FakeCardTokenizer(), delivery = aDelivery()) =>
  renderWithStore(<PaymentStep />, {
    services: { cardTokenizer },
    preloadedState: {
      checkout: checkoutAt(CheckoutStep.PAYMENT, { selection: SELECTION, delivery }),
    },
  });

const field = (name: string) => screen.getByRole('textbox', { name });

const fillCard = async (user: UserEvent, number = '4242424242424242') => {
  await user.type(field('Número de tarjeta'), number);
  await user.type(field('Nombre en la tarjeta'), 'Ana Gómez');
  await user.type(field('Vence (MM/AA)'), '0839');
  await user.type(field('CVC'), '123');
};

const continueButton = () => screen.getByRole('button', { name: 'Continuar' });

describe('PaymentStep', () => {
  it('formats the card number and shows its brand', async () => {
    const user = userEvent.setup();
    renderStep();

    await user.type(field('Número de tarjeta'), '5555555555554444');

    expect(field('Número de tarjeta')).toHaveValue('5555 5555 5555 4444');
    expect(screen.getByRole('img', { name: 'MasterCard' })).toBeInTheDocument();
  });

  it('prefills the delivery data saved earlier', () => {
    renderStep();

    expect(field('Correo electrónico')).toHaveValue('ana@example.com');
  });

  it('shows an error only after leaving the field', async () => {
    const user = userEvent.setup();
    renderStep();

    await user.type(field('CVC'), '1');
    expect(screen.queryByText('El CVC tiene 3 o 4 dígitos')).not.toBeInTheDocument();

    await user.tab();
    expect(field('CVC')).toHaveAccessibleDescription(/El CVC tiene 3 o 4 dígitos/);
  });

  it('validates delivery fields as the shopper leaves them', async () => {
    const user = userEvent.setup();
    renderStep();

    await user.clear(field('Ciudad'));
    await user.tab();

    expect(field('Ciudad')).toHaveAccessibleDescription('Este campo es obligatorio');
  });

  it('shows every error and does not tokenize an invalid card', async () => {
    const user = userEvent.setup();
    const cardTokenizer = new FakeCardTokenizer();
    renderStep(cardTokenizer, aDelivery({ email: 'nope' }));

    await user.click(continueButton());

    expect(field('Número de tarjeta')).toBeInvalid();
    expect(field('Correo electrónico')).toHaveAccessibleDescription('Escribe un correo válido');
    expect(cardTokenizer.cards).toHaveLength(0);
  });

  it('tokenizes a valid card and moves to the summary', async () => {
    const user = userEvent.setup();
    const cardTokenizer = new FakeCardTokenizer();
    const { store } = renderStep(cardTokenizer);

    await fillCard(user);
    await user.click(continueButton());

    expect(cardTokenizer.cards[0]).toMatchObject({ number: '4242424242424242', expMonth: '08' });
    expect(store.getState().checkout.step).toBe(CheckoutStep.SUMMARY);
  });

  it('explains a tokenization failure and stays on the step', async () => {
    const user = userEvent.setup();
    const cardTokenizer = new FakeCardTokenizer().answerWith(
      err({ kind: HttpErrorKind.HTTP, status: 422, messages: [] }),
    );
    const { store } = renderStep(cardTokenizer);

    await fillCard(user);
    await user.click(continueButton());

    expect(await screen.findByRole('alert')).toHaveTextContent(/rechazó la tarjeta/);
    expect(store.getState().checkout.step).toBe(CheckoutStep.PAYMENT);
  });

  it('goes back to the product when closed', async () => {
    const user = userEvent.setup();
    const { store } = renderStep();

    await user.click(screen.getByRole('button', { name: 'Cerrar pago' }));

    expect(store.getState().checkout.step).toBe(CheckoutStep.PRODUCT);
  });
});
