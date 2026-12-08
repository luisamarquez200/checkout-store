import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { aProduct } from '@test/builders/product.builder';
import { ProductCard } from './product-card';

const renderCard = (stock: number, priority = false) => {
  const onQuantityChange = jest.fn<undefined, [number]>();
  const onBuy = jest.fn<undefined, []>();
  render(
    <ProductCard
      product={aProduct().withName('Parlante').withPriceInCents(9_990_000).withStock(stock).build()}
      quantity={1}
      onQuantityChange={onQuantityChange}
      onBuy={onBuy}
      priority={priority}
    />,
  );
  return { onQuantityChange, onBuy };
};

describe('ProductCard', () => {
  it('shows the product, its price and its stock', () => {
    renderCard(8);

    expect(screen.getByRole('article', { name: 'Parlante' })).toBeInTheDocument();
    expect(screen.getByText(/99\.900/)).toBeInTheDocument();
    expect(screen.getByText('8 disponibles')).toBeInTheDocument();
  });

  it('warns when few units are left', () => {
    renderCard(2);

    expect(screen.getByText('¡Solo quedan 2!')).toBeInTheDocument();
    expect(screen.getAllByRole('option')).toHaveLength(2);
  });

  it('cannot be bought when out of stock', () => {
    renderCard(0);

    expect(screen.getByText('Agotado')).toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: 'Cantidad' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Pagar con tarjeta de crédito' })).toBeDisabled();
  });

  it('reports the chosen quantity and the purchase', async () => {
    const user = userEvent.setup();
    const { onQuantityChange, onBuy } = renderCard(8);

    await user.selectOptions(screen.getByRole('combobox', { name: 'Cantidad' }), '3');
    await user.click(screen.getByRole('button', { name: 'Pagar con tarjeta de crédito' }));

    expect(onQuantityChange).toHaveBeenCalledWith(3);
    expect(onBuy).toHaveBeenCalledTimes(1);
  });

  it('loads the main image eagerly and the rest lazily', () => {
    renderCard(8, true);
    renderCard(8);

    const [main, other] = screen.getAllByRole('presentation');
    expect(main).toHaveAttribute('loading', 'eager');
    expect(other).toHaveAttribute('loading', 'lazy');
    expect(other).toHaveAttribute('width', '600');
  });
});
