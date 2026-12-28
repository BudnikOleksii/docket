import type { FC } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { IntlProvider } from 'use-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { ItemResponseDto } from '@docket/core/src/api-contract/types.gen';
import type { ApprovalAnswer, BackendApi, ItemAnswer } from '@docket/core/src/ports/backend-api';
import { prepareAnswerDrafts } from '@docket/features/src/item-answer/lib/answer-drafts';

import type { ItemScreenProps, QueueLinkProps } from './ItemScreen';

import { ItemLink } from '../../../test/ItemLink';
import { NEVER_MARK, neverComment, neverCreateIssue } from '../../../test/open-item';
import {
  prepareItem,
  prepareMergedItem,
  prepareNotKnown,
  prepareOpenIssue,
} from '../../../test/prepare-item';
import { prepareRepository } from '../../../test/prepare-queue';
import { readMessages } from '../../../test/read-messages';
import { advanceTime } from '../../../test/render-screen';
import { ItemScreen } from './ItemScreen';

const NOW = new Date('2026-12-24T13:02:00Z');
const READ_SHA = '0bf46d3116ff4eeddbb121e3c4e491e8f0200156';
const NEW_SHA = '3b279fed0b6ebc22c2717bf536ba5bdfdfe17382';
const APPROVE = /commit [\da-f]{7}/u;
const MOVED_TEXT = 'There is a new commit, 3b279fe. The page showed 0bf46d3.';
const TWO_REQUESTS = 2;
const HALF_MINUTE_MS = 30_000;
const ALMOST_HALF_MINUTE_MS = 29_000;
const REST_MS = 1001;
const MOVED = {
  code: 'HEAD_MOVED',
  headSha: NEW_SHA,
  labelState: 'NOT_SET',
  gitHubFailureCode: null,
} as const;
const FAILURE = {
  code: 'LIMIT_REACHED',
  since: '2026-12-24T13:02:00Z',
  limitEndsAt: null,
} as const;
const REASON_LIST: ItemResponseDto['reason'][] = [
  null,
  { code: 'DEVIATION_TO_ACCEPT', itemIdList: ['B1'] },
  { code: 'AGENT_STOPPED', itemIdList: [], reportSentence: null },
  { code: 'QUESTION_TO_ANSWER' },
];

const QueueLink: FC<QueueLinkProps> = ({ children }) => <a href="/">{children}</a>;

const openPage = async (
  answer: ItemAnswer = prepareItem(),
  approveItem: BackendApi['approveItem'] = async () => new Promise(() => undefined),
) => {
  const fetchItem = vi.fn<BackendApi['fetchItem']>(async () => answer);
  const approve = vi.fn(approveItem);
  const handleApproved = vi.fn<ItemScreenProps['onApproved']>();
  const queryClient = new QueryClient();
  const renderPage = (number: string | undefined) => (
    <IntlProvider
      locale="en"
      messages={{
        ...readMessages('en', I18N_NAMESPACE.item),
        ...readMessages('en', I18N_NAMESPACE.itemAnswer),
        ...readMessages('en', I18N_NAMESPACE.itemApprove),
        ...readMessages('en', I18N_NAMESPACE.itemMarkSeen),
        ...readMessages('en', I18N_NAMESPACE.itemPage),
      }}
      timeZone="Europe/Kyiv"
    >
      <QueryClientProvider client={queryClient}>
        {number !== undefined && (
          <ItemScreen
            ItemLink={ItemLink}
            QueueLink={QueueLink}
            backendApi={{
              fetchItem,
              approveItem: approve,
              commentOnItem: neverComment,
              createIssue: neverCreateIssue,
              ...NEVER_MARK,
            }}
            number={number}
            owner="owner"
            repo="supertool"
            drafts={prepareAnswerDrafts()}
            onAnswered={() => undefined}
            onApproved={handleApproved}
          />
        )}
      </QueryClientProvider>
    </IntlProvider>
  );
  const { rerender } = render(renderPage('229'));
  await advanceTime();

  /** The page of another number, or none. */
  const goTo = async (number: string | undefined): Promise<void> => {
    rerender(renderPage(number));
    await advanceTime();
  };

  const refreshWith = async (nextAnswer: ItemAnswer): Promise<void> => {
    fetchItem.mockResolvedValue(nextAnswer);
    await advanceTime({ minutes: 1 });
  };

  return { fetchItem, approve, handleApproved, goTo, refreshWith };
};

const queryApproveButton = () => screen.queryByRole('button', { name: APPROVE });

const press = async (): Promise<void> => {
  fireEvent.click(screen.getByRole('button', { name: APPROVE }));
  await advanceTime();
};

const getHeading = () => screen.getByRole('heading', { level: 1 }).textContent;

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the button to approve', () => {
  it('stands on the page of a pull request that needs it', async () => {
    await openPage();

    expect(screen.getByRole('button', { name: 'Approve commit 0bf46d3' })).toBeVisible();
  });

  it.each<{ state: string; answer: ItemAnswer }>([
    ...REASON_LIST.map((reason) => ({
      state: `an open pull request with the reason ${reason?.code ?? 'none'}`,
      answer: prepareItem({ reason }),
    })),
    { state: 'a merged pull request', answer: prepareMergedItem() },
    { state: 'an open issue', answer: prepareOpenIssue() },
    { state: 'an item that is not known', answer: prepareNotKnown(prepareRepository()) },
  ])('is not on the page of $state', async ({ answer }) => {
    await openPage(answer);

    expect(queryApproveButton()).not.toBeInTheDocument();
    expect(screen.queryByText(/approving waits/iu)).not.toBeInTheDocument();
  });
});

describe('while an approval runs', () => {
  it('the page stays as it is, also when the user comes back to it', async () => {
    const { approve, goTo } = await openPage();
    await press();
    await goTo(undefined);
    await goTo('229');
    await press();

    expect(approve).toHaveBeenCalledOnce();
    expect(getHeading()).toBe('Approval needed: 1 line of agent rules and scripts');
    expect(queryApproveButton()).toHaveTextContent('Approving commit 0bf46d3…');
  });

  it('a slow answer is waited for, and then the success is reported', async () => {
    const { handleApproved } = await openPage(
      undefined,
      async () =>
        new Promise<ApprovalAnswer>((resolve) => {
          setTimeout(() => {
            resolve({ headSha: READ_SHA });
          }, HALF_MINUTE_MS);
        }),
    );
    await press();
    await advanceTime({ milliseconds: ALMOST_HALF_MINUTE_MS });

    expect(queryApproveButton()).toHaveAttribute('aria-disabled', 'true');
    expect(handleApproved).not.toHaveBeenCalled();

    await advanceTime({ milliseconds: REST_MS });

    expect(handleApproved).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ repositoryName: 'supertool', number: '229', headSha: READ_SHA }),
    );
  });

  it('another item starts new', async () => {
    const { goTo, fetchItem } = await openPage();
    await press();
    fetchItem.mockResolvedValue(prepareItem({ number: 230, headSha: NEW_SHA }));
    await goTo('230');

    expect(queryApproveButton()).toHaveTextContent('Approve commit 3b279fe');
    expect(queryApproveButton()).toHaveAttribute('aria-disabled', 'false');
    expect(screen.queryByText(MOVED_TEXT)).not.toBeInTheDocument();
  });
});

describe('a head that moves by a refresh', () => {
  const NEW_ITEM = prepareItem({ headSha: NEW_SHA });

  it('waits for its review, and then can be approved', async () => {
    const { approve, refreshWith } = await openPage();
    await refreshWith({ ...NEW_ITEM, headReview: null, reason: null });

    expect(screen.getByRole('status')).toHaveTextContent(MOVED_TEXT);
    expect(queryApproveButton()).toHaveAttribute('aria-disabled', 'true');

    await refreshWith(NEW_ITEM);
    await press();

    expect(screen.getByRole('status')).toHaveTextContent(MOVED_TEXT);
    expect(approve).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ headSha: NEW_SHA }));
  });

  it.each<{ state: string; answer: ItemAnswer; heading: string }>([
    {
      state: 'merged without a review',
      answer: prepareMergedItem({
        headSha: NEW_SHA,
        headReview: null,
        reasonList: [{ code: 'MERGED_PAST_REVIEW' }],
      }),
      heading: 'Merged past the review',
    },
    {
      state: 'not known any more',
      answer: prepareNotKnown(prepareRepository()),
      heading: 'Docket does not know supertool #229',
    },
  ])('leaves nothing on the page when it is $state', async ({ answer, heading }) => {
    const { refreshWith } = await openPage(undefined, async () => MOVED);
    await press();

    expect(screen.getByRole('status')).toHaveTextContent(MOVED_TEXT);

    await refreshWith(answer);

    expect(getHeading()).toBe(heading);
    expect(queryApproveButton()).not.toBeInTheDocument();
    expect(screen.queryByText(MOVED_TEXT)).not.toBeInTheDocument();
  });
});

describe('after a failure', () => {
  it('the item is asked for again, and approving waits for GitHub', async () => {
    const { fetchItem } = await openPage(undefined, async () => ({
      code: 'GITHUB_FAILED',
      headSha: READ_SHA,
      labelState: 'NOT_SET',
      gitHubFailureCode: 'LIMIT_REACHED',
    }));
    fetchItem.mockResolvedValue(
      prepareItem({ repository: prepareRepository({ failure: FAILURE }) }),
    );
    await press();
    await advanceTime({ milliseconds: REST_MS });

    expect(fetchItem).toHaveBeenCalledTimes(TWO_REQUESTS);
    expect(screen.getByRole('button', { name: 'Approving waits for GitHub' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(
      'The limit of requests to GitHub is reached.',
    );
  });
});
