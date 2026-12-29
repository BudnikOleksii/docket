import type { FC, PropsWithChildren } from 'react';
import type { Messages } from 'use-intl';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { IntlProvider } from 'use-intl';

import type { LocaleCode } from '@docket/config/src/i18n/locales';

import type { PreferenceState } from './composition/create-preference-state';

import { usePreferences } from './use-preferences';

export type AppProvidersProps = PropsWithChildren<{
  preferenceState: PreferenceState;
  messagesByLocale: Record<LocaleCode, Messages>;
}>;

const queryClient = new QueryClient();

const getBrowserTimeZone = (): string => new Intl.DateTimeFormat().resolvedOptions().timeZone;

export const AppProviders: FC<AppProvidersProps> = ({
  preferenceState,
  messagesByLocale,
  children,
}) => {
  const { locale } = usePreferences(preferenceState);

  return (
    <IntlProvider
      locale={locale}
      messages={messagesByLocale[locale]}
      timeZone={getBrowserTimeZone()}
    >
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </IntlProvider>
  );
};
