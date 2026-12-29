import { QueryClient } from '@tanstack/react-query';
import { screen } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { QueueResponseDto } from '@docket/core/src/api-contract/types.gen';
import type { BackendApi } from '@docket/core/src/ports/backend-api';
import { prepareQueueQuery } from '@docket/entities/src/item/api/prepare-queue-query';

import type { QueueScreenProps } from './QueueScreen';

import { ItemLink } from '../../../test/ItemLink';
import { NEVER_MARK } from '../../../test/open-item';
import { prepareAnswer, prepareWaitingItem } from '../../../test/prepare-queue';
import { advanceTime, renderScreen } from '../../../test/render-screen';
import { QueueLink, SettingsLink } from '../../../test/screen-links';
import { prepareOpenDays } from '../lib/open-days';
import { QueueScreen } from './QueueScreen';

type Approval = NonNullable<QueueScreenProps['decision']>;

const NOW = new Date('2026-12-24T13:02:00Z');
const MESSAGE = 'Approved: supertool #229, commit 0bf46d3.';
const FIRST = 230;
const SECOND = 231;
const CARD: Approval['nextFocus'] = {
  kind: 'CARD',
  url: `https://github.com/owner/supertool/issues/${SECOND}`,
};
const QUEUE = prepareAnswer({
  waitingList: [FIRST, SECOND].map((number) => prepareWaitingItem({ number })),
});

const APPROVAL = {
  repositoryName: 'supertool',
  number: '229',
  headSha: '0bf46d3116ff4eeddbb121e3c4e491e8f0200156',
};
const ANSWER = { repositoryName: 'supertool', number: '230', isResumed: true };

interface OpenQueueOptions {
  decision?: typeof ANSWER | typeof APPROVAL;
  nextFocus: Approval['nextFocus'];
  /** What the tab has from before the approval. */
  storedQueue?: QueueResponseDto;
  fetchQueue?: BackendApi['fetchQueue'];
}

const failToFetch: BackendApi['fetchQueue'] = async () => {
  throw new Error('no answer');
};

const openQueue = async ({
  decision = APPROVAL,
  nextFocus,
  storedQueue,
  fetchQueue: answerQueue = async () => QUEUE,
}: OpenQueueOptions) => {
  const fetchQueue = vi.fn(answerQueue);
  const queryClient = new QueryClient();
  const { queryKey } = prepareQueueQuery({
    backendApi: { fetchQueue },
    timeZone: 'Europe/Kyiv',
  });
  queryClient.setQueryData(queryKey, storedQueue);
  await queryClient.invalidateQueries({ queryKey });
  await renderScreen({
    queryClient,
    screenElement: (
      <StrictMode>
        <QueueScreen
          ItemLink={ItemLink}
          QueueLink={QueueLink}
          SettingsLink={SettingsLink}
          decision={{ ...decision, nextFocus }}
          backendApi={{ fetchQueue, ...NEVER_MARK }}
          openDays={prepareOpenDays()}
        />
      </StrictMode>
    ),
  });

  return fetchQueue;
};

const getCard = (number: number) =>
  screen
    .getAllByRole('link')
    .find((link) => link.getAttribute('href') === `/owner/supertool/${number}`);

const getHeading = () => screen.getByRole('heading', { level: 1 });

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the queue after an answer', () => {
  it.each([
    { decision: ANSWER, text: 'Posted: supertool #230. The agent can continue.' },
    { decision: { ...ANSWER, isResumed: false }, text: 'Posted: supertool #230.' },
  ])('says "$text", with the focus on the next card', async ({ decision, text }) => {
    await openQueue({ decision, nextFocus: CARD, storedQueue: QUEUE });

    expect(screen.getByRole('status').textContent).toBe(text);
    expect(getCard(SECOND)).toHaveFocus();
  });
});

describe('the queue after an approval', () => {
  it('says below its heading what was approved', async () => {
    await openQueue({ nextFocus: CARD, storedQueue: QUEUE });
    const message = screen.getByText(MESSAGE);

    expect(screen.getByRole('status')).toHaveTextContent(MESSAGE);
    expect(getHeading().compareDocumentPosition(message)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it.each<{ state: string; options: OpenQueueOptions; getElement: () => HTMLElement | undefined }>([
    {
      state: 'the card that followed',
      options: { nextFocus: CARD, storedQueue: QUEUE },
      getElement: () => getCard(SECOND),
    },
    {
      state: 'that card, also when the queue cannot be loaded again',
      options: { nextFocus: CARD, storedQueue: QUEUE, fetchQueue: failToFetch },
      getElement: () => getCard(SECOND),
    },
    {
      state: 'the first card when the queue was not loaded',
      options: { nextFocus: { kind: 'FIRST_CARD' } },
      getElement: () => getCard(FIRST),
    },
    {
      state: 'the heading when no card followed',
      options: { nextFocus: { kind: 'HEADING' }, storedQueue: QUEUE },
      getElement: getHeading,
    },
    {
      state: 'the heading when nothing waits',
      options: { nextFocus: { kind: 'FIRST_CARD' }, fetchQueue: async () => prepareAnswer() },
      getElement: getHeading,
    },
    {
      state: 'the heading when the queue was never loaded and cannot be',
      options: { nextFocus: { kind: 'FIRST_CARD' }, fetchQueue: failToFetch },
      getElement: getHeading,
    },
  ])('puts the focus on $state', async ({ options, getElement }) => {
    await openQueue(options);

    expect(getElement()).toHaveFocus();
  });

  it('says that the API does not answer, and keeps the focus when cards come later', async () => {
    const fetchQueue = await openQueue({
      nextFocus: { kind: 'FIRST_CARD' },
      fetchQueue: failToFetch,
    });

    expect(screen.getByRole('alert')).toHaveTextContent('The API does not answer.');
    expect(screen.getByRole('status')).toHaveTextContent(MESSAGE);

    fetchQueue.mockResolvedValue(QUEUE);
    await advanceTime({ minutes: 1 });

    expect(getCard(FIRST)).toBeVisible();
    expect(getHeading()).toHaveFocus();
  });

  it('sets the focus once', async () => {
    await openQueue({ nextFocus: CARD, storedQueue: QUEUE });
    getCard(FIRST)?.focus();
    await advanceTime({ minutes: 2 });

    expect(getCard(FIRST)).toHaveFocus();
  });
});
