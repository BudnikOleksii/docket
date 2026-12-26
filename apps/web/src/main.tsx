import '@docket/ui/src/styles/fonts.scss';
import '@docket/ui/src/styles/index.scss';
import { createRouter, RouterProvider } from '@tanstack/react-router';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { AppProviders } from '@docket/app-shell/src/AppProviders';
import { createPorts } from '@docket/app-shell/src/composition/create-ports';
import { getSupportedLocale } from '@docket/config/src/i18n/locales';

import { MESSAGES_BY_LOCALE } from './i18n/messages';
import { getScrollKey } from './navigation/get-scroll-key';
import { setQueuePlace } from './navigation/queue-place';
import { routeTree } from './routeTree.gen';

const router = createRouter({
  routeTree,
  context: createPorts(),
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

const locale = getSupportedLocale(navigator.languages);

document.documentElement.lang = locale;

createRoot(rootElement).render(
  <StrictMode>
    <AppProviders locale={locale} messages={MESSAGES_BY_LOCALE[locale]}>
      <RouterProvider router={router} />
    </AppProviders>
  </StrictMode>,
);
