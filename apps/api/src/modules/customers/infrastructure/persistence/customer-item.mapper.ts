import { z } from 'zod';
import { Customer } from '@modules/customers/domain/customer.entity';
import { type ItemMapper, parseItem } from '@shared/infrastructure/dynamodb/item-mapper';

const customerItemSchema = z.object({
  id: z.string(),
  fullName: z.string(),
  email: z.string(),
  phone: z.string(),
  createdAt: z.iso.datetime(),
});

export const customerItemMapper: ItemMapper<Customer> = {
  toItem: (customer) => ({
    id: customer.id,
    fullName: customer.fullName,
    email: customer.email.value,
    phone: customer.phone,
    createdAt: customer.createdAt.toISOString(),
  }),
  fromItem: (item) =>
    parseItem('customer', customerItemSchema, item, (data) =>
      Customer.create({ ...data, createdAt: new Date(data.createdAt) }),
    ),
};
