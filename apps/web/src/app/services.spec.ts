import { env } from '@/shared/config/env';
import { createServices } from './services';

describe('createServices', () => {
  it('builds the API adapters', () => {
    const services = createServices(env);

    expect(typeof services.productsApi.list).toBe('function');
  });
});
