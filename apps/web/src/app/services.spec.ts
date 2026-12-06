import { env } from '@/shared/config/env';
import { createServices } from './services';

describe('createServices', () => {
  it('builds every adapter the thunks need', () => {
    const services = createServices(env);

    expect(Object.keys(services).sort()).toEqual([
      'cardTokenizer',
      'checkoutApi',
      'productsApi',
      'transactionsApi',
    ]);
  });
});
