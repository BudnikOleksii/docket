import type { FC, PropsWithChildren } from 'react';
import type { Messages } from 'use-intl';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { IntlProvider } from 'use-intl';

import type { LocaleCode } from '@docket/config/src/i18n/locales';

export type AppProvidersProps = PropsWithChildren<{
  locale: LocaleCode;
  messages: Messages;
}>;

const queryClient = new QueryClient();

const getBrowserTimeZone = (): string => new Intl.DateTimeFormat().resolvedOptions().timeZone;

export const AppProviders: FC<AppProvidersProps> = ({ locale, messages, children }) => (
  <IntlProvider locale={locale} messages={messages} timeZone={getBrowserTimeZone()}>
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  </IntlProvider>
);
