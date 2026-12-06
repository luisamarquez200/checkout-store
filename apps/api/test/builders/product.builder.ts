import { Product, type ProductProps } from '@modules/products/domain/product.entity';
import { Money } from '@shared/domain/money.value-object';
import { unwrap } from '@test/support/unwrap';

export const PRODUCT_ID = '6f1c2a0e-8a4b-4f61-9a3e-1d2b3c4d5e01';

class ProductBuilder {
  private props: ProductProps = {
    id: PRODUCT_ID,
    name: 'Wireless Headphones',
    description: 'Noise cancelling over-ear headphones',
    price: unwrap(Money.create(25_000_000)),
    stock: 5,
    imageUrl: '/images/products/headphones.webp',
  };

  withId(id: string): this {
    this.props = { ...this.props, id };
    return this;
  }

  withName(name: string): this {
    this.props = { ...this.props, name };
    return this;
  }

  withPriceInCents(priceInCents: number): this {
    this.props = { ...this.props, price: unwrap(Money.create(priceInCents)) };
    return this;
  }

  withStock(stock: number): this {
    this.props = { ...this.props, stock };
    return this;
  }

  build(): Product {
    return unwrap(Product.create(this.props));
  }
}

export const aProduct = (): ProductBuilder => new ProductBuilder();
