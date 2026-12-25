import type { ReactElement } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render } from '@testing-library/react';
import { IntlProvider } from 'use-intl';
import { vi } from 'vitest';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { LocaleCode } from '@docket/config/src/i18n/locales';
import type {
  CheckedRepositoryDto,
  QueueDayDto,
  QueuePullRequestDto,
  QueueResponseDto,
  QueueRowDto,
  WaitingItemDto,
} from '@docket/core/src/api-contract/types.gen';

import { readMessages } from './read-messages';

const MINUTE_MS = 60_000;
const NO_TIME = 0;
const DEFAULT_NUMBER = 131;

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

interface RenderQueueOptions {
  screenElement: ReactElement;
  locale?: LocaleCode;
}

export const renderQueue = async ({
  screenElement,
  locale = 'en',
}: RenderQueueOptions): Promise<void> => {
  render(
    <IntlProvider
      locale={locale}
      messages={{
        ...readMessages(locale, I18N_NAMESPACE.item),
        ...readMessages(locale, I18N_NAMESPACE.queue),
      }}
      timeZone="Europe/Kyiv"
    >
      <QueryClientProvider client={new QueryClient()}>{screenElement}</QueryClientProvider>
    </IntlProvider>,
  );
  await advanceTime();
};

interface PullRequestValues {
  number?: number;
  name?: string;
}

export const preparePullRequest = ({
  number = DEFAULT_NUMBER,
  name = 'supertool',
}: PullRequestValues = {}): QueuePullRequestDto => ({
  repository: { owner: 'owner', name },
  number,
  title: `feat: change ${number}`,
  url: `https://github.com/owner/${name}/pull/${number}`,
  mergedAt: '2026-12-24T10:00:00Z',
});

export const prepareRow = (values?: PullRequestValues): QueueRowDto => ({
  ...preparePullRequest(values),
  reasonList: [{ code: 'MERGED_PAST_REVIEW' }],
});

export const prepareDay = ({
  date = '2026-12-24',
  rowList = [],
  quietList = [],
}: Partial<QueueDayDto>): QueueDayDto => ({
  date,
  mergedCount: rowList.length + quietList.length,
  rowList,
  quietList,
});

export const prepareWaitingItem = ({
  number = DEFAULT_NUMBER,
  name = 'supertool',
  waitingSince = '2026-12-24T12:53:00Z',
}: PullRequestValues & { waitingSince?: string } = {}): WaitingItemDto => ({
  repository: { owner: 'owner', name },
  number,
  title: `feat: waits ${number}`,
  url: `https://github.com/owner/${name}/issues/${number}`,
  waitingSince,
  reason: { code: 'QUESTION_TO_ANSWER' },
});

export const prepareRepository = ({
  name = 'supertool',
  readAt = '2026-12-24T13:00:00Z',
  failure = null,
}: Partial<Omit<CheckedRepositoryDto, 'owner'>> = {}): CheckedRepositoryDto => ({
  owner: 'owner',
  name,
  readAt,
  failure,
});

export const prepareAnswer = (overrides: Partial<QueueResponseDto> = {}): QueueResponseDto => ({
  repositoryList: [prepareRepository()],
  waitingList: [],
  dayList: [prepareDay({ rowList: [prepareRow()] })],
  ...overrides,
});
