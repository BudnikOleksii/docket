import '@docket/ui/src/styles/fonts.scss';
import '@docket/ui/src/styles/index.scss';
import { createRouter, RouterProvider } from '@tanstack/react-router';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { IntlProvider } from 'use-intl';

import { getSupportedLocale } from '@docket/config/src/i18n/locales';

import { MESSAGES_BY_LOCALE } from './i18n/messages';
import { routeTree } from './routeTree.gen';

const router = createRouter({ routeTree });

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
    <IntlProvider locale={locale} messages={MESSAGES_BY_LOCALE[locale]}>
      <RouterProvider router={router} />
    </IntlProvider>
  </StrictMode>,
);
