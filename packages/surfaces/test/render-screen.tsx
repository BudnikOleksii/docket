import type { ReactElement } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render } from '@testing-library/react';
import { IntlProvider } from 'use-intl';
import { vi } from 'vitest';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { LocaleCode } from '@docket/config/src/i18n/locales';

import { readMessages } from './read-messages';

const MINUTE_MS = 60_000;
const NO_TIME = 0;

interface AdvanceTimeOptions {
  minutes?: number;
  milliseconds?: number;
}

export const advanceTime = async ({
  minutes = NO_TIME,
  milliseconds = NO_TIME,
}: AdvanceTimeOptions = {}): Promise<void> => {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(minutes * MINUTE_MS + milliseconds);
  });
};

interface RenderScreenOptions {
  screenElement: ReactElement;
  locale?: LocaleCode;
  queryClient?: QueryClient;
}

export const renderScreen = async ({
  screenElement,
  locale = 'en',
  queryClient = new QueryClient(),
}: RenderScreenOptions): Promise<void> => {
  render(
    <IntlProvider
      locale={locale}
      messages={{
        ...readMessages(locale, I18N_NAMESPACE.issueCreate),
        ...readMessages(locale, I18N_NAMESPACE.item),
        ...readMessages(locale, I18N_NAMESPACE.itemAnswer),
        ...readMessages(locale, I18N_NAMESPACE.itemApprove),
        ...readMessages(locale, I18N_NAMESPACE.itemMarkSeen),
        ...readMessages(locale, I18N_NAMESPACE.itemPage),
        ...readMessages(locale, I18N_NAMESPACE.queue),
        ...readMessages(locale, I18N_NAMESPACE.repositoryManage),
        ...readMessages(locale, I18N_NAMESPACE.settings),
      }}
      timeZone="Europe/Kyiv"
    >
      <QueryClientProvider client={queryClient}>{screenElement}</QueryClientProvider>
    </IntlProvider>,
  );
  await advanceTime();
};

/** The settings ask for the connection only when they have the list, which is one more tick. */
export const waitForConnection = async (): Promise<void> => {
  await advanceTime({ milliseconds: 1 });
};

export const setVisibility = async (visibility: DocumentVisibilityState): Promise<void> => {
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(visibility);
  document.dispatchEvent(new Event('visibilitychange', { bubbles: true }));
  await advanceTime();
};
