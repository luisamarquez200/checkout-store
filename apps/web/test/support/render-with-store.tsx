import { render, type RenderResult } from '@testing-library/react';
import type { ReactElement } from 'react';
import { AppProviders } from '@/app/providers';
import { type AppServices, type AppStore, createAppStore, type RootState } from '@/app/store';
import { FakeProductsApi } from '@test/fakes/fake-products-api';

export interface RenderWithStoreOptions {
  services?: Partial<AppServices>;
  preloadedState?: Partial<RootState>;
}

export const fakeServices = (overrides: Partial<AppServices> = {}): AppServices => ({
  productsApi: new FakeProductsApi(),
  ...overrides,
});

export const renderWithStore = (
  ui: ReactElement,
  { services, preloadedState }: RenderWithStoreOptions = {},
): RenderResult & { store: AppStore } => {
  const store = createAppStore(fakeServices(services), preloadedState);
  return { store, ...render(<AppProviders store={store}>{ui}</AppProviders>) };
};
