import type { FC, ReactElement } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { StrictMode } from 'react';
import { IntlProvider } from 'use-intl';
import { vi } from 'vitest';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { LocaleCode } from '@docket/config/src/i18n/locales';
import type { ApprovalAnswer, BackendApi, ItemAnswer } from '@docket/core/src/ports/backend-api';

import type { ItemApprovalProps } from '../src/item-approve/ui/ItemApproval';

import { ItemApproval } from '../src/item-approve/ui/ItemApproval';
import { preparePullRequest } from './prepare-pull-request';
import { readMessages } from './read-messages';

export const CONTENT = 'The lines';

const NO_DELAY = 0;

interface TextsProps {
  locale: LocaleCode;
  children: ReactElement;
}

export const Texts: FC<TextsProps> = ({ locale, children }) => (
  <IntlProvider
    locale={locale}
    messages={{
      ...readMessages(locale, I18N_NAMESPACE.item),
      ...readMessages(locale, I18N_NAMESPACE.itemAnswer),
      ...readMessages(locale, I18N_NAMESPACE.itemApprove),
    }}
    timeZone="Europe/Kyiv"
  >
    {children}
  </IntlProvider>
);

interface OpenPageOptions {
  answer?: ItemAnswer;
  approveItem?: BackendApi['approveItem'];
  locale?: LocaleCode;
}

/** `show` is a refresh of the page, `leave` and `open` are the way to the queue and back. */
export const openPage = ({
  answer = preparePullRequest(),
  approveItem = async () => new Promise<ApprovalAnswer>(() => undefined),
  locale = 'en',
}: OpenPageOptions = {}) => {
  const approve = vi.fn(approveItem);
  const handleApproved = vi.fn<ItemApprovalProps['onApproved']>();
  const queryClient = new QueryClient();

  const renderPage = (shownAnswer: ItemAnswer | undefined) => (
    <StrictMode>
      <Texts locale={locale}>
        <QueryClientProvider client={queryClient}>
          {shownAnswer !== undefined && (
            <ItemApproval
              answer={shownAnswer}
              backendApi={{ approveItem: approve }}
              number="229"
              owner="owner"
              repo="supertool"
              onApproved={handleApproved}
            >
              <p>{CONTENT}</p>
            </ItemApproval>
          )}
        </QueryClientProvider>
      </Texts>
    </StrictMode>
  );
  const { rerender } = render(renderPage(answer));

  const show = (nextAnswer: ItemAnswer): void => {
    rerender(renderPage(nextAnswer));
  };

  const leave = (): void => {
    rerender(renderPage(undefined));
  };

  return { approve, handleApproved, show, leave };
};

export const getApproveButton = (): HTMLElement =>
  screen.getByRole('button', { name: /commit|коміт|GitHub/iu });

/** The cache tells its readers in a microtask (`vitest.setup.ts`), so before the next task. */
export const waitForCache = async (): Promise<void> => {
  await act(async () => {
    await new Promise((resolve) => {
      setTimeout(resolve, NO_DELAY);
    });
  });
};

export const press = async (button: HTMLElement = getApproveButton()): Promise<void> => {
  button.focus();
  fireEvent.click(button);
  await waitForCache();
};
