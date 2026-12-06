import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/app/app';
import { AppProviders } from '@/app/providers';
import { createServices } from '@/app/services';
import { createAppStore } from '@/app/store';
import { env } from '@/shared/config/env';
import '@/shared/styles/globals.scss';

const container = document.getElementById('root');

if (container) {
  const store = createAppStore(createServices(env));
  createRoot(container).render(
    <StrictMode>
      <AppProviders store={store}>
        <App />
      </AppProviders>
    </StrictMode>,
  );
}
