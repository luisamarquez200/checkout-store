import { render, type RenderResult } from '@testing-library/react';
import type { ReactElement } from 'react';
import { AppProviders } from '@/app/providers';
import { type AppServices, type AppStore, type AppStoreOptions, createAppStore } from '@/app/store';
import { FakeCardTokenizer } from '@test/fakes/fake-card-tokenizer';
import { FakeCheckoutApi } from '@test/fakes/fake-checkout-api';
import { FakeProductsApi } from '@test/fakes/fake-products-api';
import { FakeTransactionsApi } from '@test/fakes/fake-transactions-api';

export interface RenderWithStoreOptions extends AppStoreOptions {
  services?: Partial<AppServices>;
}

export const fakeServices = (overrides: Partial<AppServices> = {}): AppServices => ({
  productsApi: new FakeProductsApi(),
  checkoutApi: new FakeCheckoutApi(),
  cardTokenizer: new FakeCardTokenizer(),
  transactionsApi: new FakeTransactionsApi(),
  ...overrides,
});

export const renderWithStore = (
  ui: ReactElement,
  { services, ...storeOptions }: RenderWithStoreOptions = {},
): RenderResult & { store: AppStore } => {
  const store = createAppStore(fakeServices(services), storeOptions);
  return { store, ...render(<AppProviders store={store}>{ui}</AppProviders>) };
};
