import { z } from 'zod';
import { Product } from '@modules/products/domain/product.entity';
import { Currency, Money } from '@shared/domain/money.value-object';
import { type ItemMapper, parseItem } from '@shared/infrastructure/dynamodb/item-mapper';
import { andThen } from '@shared/result';

const productItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  priceInCents: z.number(),
  currency: z.enum(Currency),
  stock: z.number(),
  imageUrl: z.string(),
});

export const productItemMapper: ItemMapper<Product> = {
  toItem: (product) => ({
    id: product.id,
    name: product.name,
    description: product.description,
    priceInCents: product.price.amountInCents,
    currency: product.price.currency,
    stock: product.stock,
    imageUrl: product.imageUrl,
  }),
  fromItem: (item) =>
    parseItem('product', productItemSchema, item, ({ priceInCents, currency, ...data }) =>
      andThen(Money.create(priceInCents, currency), (price) => Product.create({ ...data, price })),
    ),
};
