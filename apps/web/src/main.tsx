import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/app/app';
import { AppProviders } from '@/app/providers';
import { createServices } from '@/app/services';
import { loadSession } from '@/app/session-persistence';
import { createAppStore } from '@/app/store';
import { env } from '@/shared/config/env';
import { createSafeStorage } from '@/shared/lib/safe-storage';
import '@/shared/styles/globals.scss';

const container = document.getElementById('root');

if (container) {
  const storage = createSafeStorage();
  const store = createAppStore(createServices(env), {
    preloadedState: loadSession(storage),
    persistTo: storage,
  });
  createRoot(container).render(
    <StrictMode>
      <AppProviders store={store}>
        <App />
      </AppProviders>
    </StrictMode>,
  );
}
