import '@docket/ui/src/styles/fonts.scss';
import '@docket/ui/src/styles/index.scss';
import { createRouter, RouterProvider } from '@tanstack/react-router';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { AppProviders } from '@docket/app-shell/src/AppProviders';
import { createAppContext } from '@docket/app-shell/src/composition/create-app-context';

import { MESSAGES_BY_LOCALE } from './i18n/messages';
import { getScrollKey } from './navigation/get-scroll-key';
import { setQueuePlace } from './navigation/queue-place';
import { routeTree } from './routeTree.gen';

const context = createAppContext(navigator.languages);

const router = createRouter({
  routeTree,
  context,
  scrollRestoration: true,
  getScrollRestorationKey: getScrollKey,
});

setQueuePlace(router.history.location.state.queuePlace);

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}

const rootElement = document.querySelector('#root');

if (rootElement === null) {
  throw new Error('index.html has no #root element');
}

createRoot(rootElement).render(
  <StrictMode>
    <AppProviders messagesByLocale={MESSAGES_BY_LOCALE} preferenceState={context.preferenceState}>
      <RouterProvider router={router} />
    </AppProviders>
  </StrictMode>,
);
