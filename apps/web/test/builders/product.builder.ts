import type { Product } from '@/features/products';

export const PRODUCT_ID = '6f1c2a0e-8a4b-4f61-9a3e-1d2b3c4d5e01';

class ProductBuilder {
  private product: Product = {
    id: PRODUCT_ID,
    name: 'Audífonos inalámbricos',
    description: 'Cancelación de ruido y 30 horas de batería.',
    priceInCents: 34_990_000,
    currency: 'COP',
    stock: 8,
    imageUrl: '/images/products/headphones.webp',
  };

  withId(id: string): this {
    this.product = { ...this.product, id };
    return this;
  }

  withName(name: string): this {
    this.product = { ...this.product, name };
    return this;
  }

  withStock(stock: number): this {
    this.product = { ...this.product, stock };
    return this;
  }

  withPriceInCents(priceInCents: number): this {
    this.product = { ...this.product, priceInCents };
    return this;
  }

  build(): Product {
    return { ...this.product };
  }
}

export const aProduct = (): ProductBuilder => new ProductBuilder();
