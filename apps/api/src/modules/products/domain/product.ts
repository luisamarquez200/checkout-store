export interface Product {
  id: string;
  name: string;
  description: string;
  priceInCents: number;
  currency: 'COP';
  stock: number;
  imageUrl: string;
}

export const hasStockFor = (product: Product, quantity: number): boolean =>
  product.stock >= quantity;
