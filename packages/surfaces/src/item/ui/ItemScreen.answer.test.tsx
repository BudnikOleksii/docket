import type { FC } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { IntlProvider } from 'use-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { ItemResponseDto } from '@docket/core/src/api-contract/types.gen';
import type { BackendApi, ItemAnswer } from '@docket/core/src/ports/backend-api';

import type { ItemScreenProps, QueueLinkProps } from './ItemScreen';

import { ItemLink } from '../../../test/ItemLink';
import { NEVER_MARK, neverApprove, neverCreateIssue } from '../../../test/open-item';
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
import { prepareItemDrafts } from './prepare-item-drafts';

const NOW = new Date('2026-12-24T13:02:00Z');
const TEXT = ' Yes.\n';
const SEND = 'Send and let the agent continue';
const STOPPED: ItemResponseDto['reason'] = {
  code: 'AGENT_STOPPED',
  itemIdList: ['A2'],
  reportSentence: null,
};
const STOPPED_ISSUE = prepareOpenIssue({ reason: STOPPED, waitingSince: '2026-12-24T12:41:38Z' });
const REASON_LIST: ItemResponseDto['reason'][] = [
  null,
  prepareItem().reason,
  { code: 'DEVIATION_TO_ACCEPT', itemIdList: ['B1'] },
  STOPPED,
  { code: 'QUESTION_TO_ANSWER' },
];

const QueueLink: FC<QueueLinkProps> = ({ children }) => <a href="/">{children}</a>;

/** `goTo` without a number is the way to the queue. */
const openPage = async (
  answer: ItemAnswer,
  commentOnItem: BackendApi['commentOnItem'] = async () => ({ isResumed: true }),
) => {
  const fetchItem = vi.fn<BackendApi['fetchItem']>(async () => answer);
  const comment = vi.fn(commentOnItem);
  const handleAnswered = vi.fn<ItemScreenProps['onAnswered']>();
  const queryClient = new QueryClient();
  const drafts = prepareItemDrafts();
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
              approveItem: neverApprove,
              commentOnItem: comment,
              createIssue: neverCreateIssue,
              ...NEVER_MARK,
            }}
            drafts={drafts}
            number={number}
            owner="owner"
            repo="supertool"
            onAnswered={handleAnswered}
            onApproved={() => undefined}
          />
        )}
      </QueryClientProvider>
    </IntlProvider>
  );
  const { rerender } = render(renderPage('230'));
  await advanceTime();

  return {
    fetchItem,
    comment,
    handleAnswered,
    goTo: async (number: string | undefined): Promise<void> => {
      rerender(renderPage(number));
      await advanceTime();
    },
    refreshWith: async (nextAnswer: ItemAnswer): Promise<void> => {
      fetchItem.mockResolvedValue(nextAnswer);
      await advanceTime({ minutes: 1 });
    },
  };
};

const getField = () => screen.getByRole('textbox');

const type = (text: string): void => {
  fireEvent.change(getField(), { target: { value: text } });
};

const press = async (name: string): Promise<void> => {
  fireEvent.click(screen.getByRole('button', { name }));
  await advanceTime();
};

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('what can be answered', () => {
  it.each(REASON_LIST.map((reason) => ({ name: reason?.code ?? 'no reason', reason })))(
    'is an open pull request with $name, with a comment',
    async ({ reason }) => {
      await openPage(prepareItem({ reason }));

      expect(getField()).toHaveAccessibleName('Your comment');
    },
  );

  it.each<{ name: string; answer: ItemAnswer; button: string }>([
    { name: 'a stopped issue', answer: STOPPED_ISSUE, button: SEND },
    {
      name: 'a question',
      answer: prepareOpenIssue({ reason: { code: 'QUESTION_TO_ANSWER' } }),
      button: 'Send',
    },
  ])('is $name, with "$button"', async ({ answer, button }) => {
    await openPage(answer);

    expect(getField()).toHaveAccessibleName('Your answer');
    expect(screen.getByRole('button', { name: button })).toBeInTheDocument();
  });

  it.each<{ name: string; answer: ItemAnswer }>([
    { name: 'a merged pull request', answer: prepareMergedItem() },
    { name: 'an item that is not known', answer: prepareNotKnown(prepareRepository()) },
    { name: 'an issue without a reason', answer: prepareOpenIssue() },
  ])('is not $name', async ({ answer }) => {
    await openPage(answer);

    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });
});

describe('the page of an item to answer', () => {
  it('has the approval and the comment in one panel, in this order', async () => {
    await openPage(prepareItem());
    const approve = screen.getByRole('button', { name: 'Approve commit 0bf46d3' });

    expect(approve.compareDocumentPosition(getField())).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(approve.parentElement).toContainElement(getField());
  });

  it('sends the text and says that it is answered', async () => {
    const { comment, handleAnswered } = await openPage(STOPPED_ISSUE);
    type(TEXT);
    await press(SEND);

    expect(comment).toHaveBeenCalledExactlyOnceWith({
      owner: 'owner',
      repo: 'supertool',
      number: '230',
      body: TEXT,
      resume: true,
    });
    expect(handleAnswered).toHaveBeenCalledOnce();
  });

  it('keeps the text over a refresh, the queue and another item', async () => {
    const { goTo, refreshWith } = await openPage(STOPPED_ISSUE);
    type(TEXT);
    await refreshWith(prepareOpenIssue({ reason: STOPPED, title: 'new' }));

    expect(getField()).toHaveValue(TEXT);

    await goTo(undefined);
    await goTo('229');

    expect(getField()).toHaveValue('');

    await goTo('230');

    expect(getField()).toHaveValue(TEXT);
  });

  it('keeps the text and the field when a refresh takes the reason away', async () => {
    const { refreshWith } = await openPage(STOPPED_ISSUE);
    type(TEXT);
    await refreshWith(prepareOpenIssue());

    expect(getField()).toHaveValue(TEXT);
    expect(screen.getByRole('button', { name: 'Send' })).toBeInTheDocument();
  });

  it('asks for the item again after a failure', async () => {
    const { fetchItem } = await openPage(STOPPED_ISSUE, async () => {
      throw new Error('no answer');
    });
    fetchItem.mockClear();
    type(TEXT);
    await press(SEND);

    expect(fetchItem).toHaveBeenCalledOnce();
    // One next to the button of the column, and one in the bar.
    expect(screen.getAllByRole('alert').map(({ textContent }) => textContent)).toEqual([
      expect.stringContaining('It is not known whether your comment is posted.'),
      expect.stringContaining('It is not known whether your comment is posted.'),
    ]);
  });
});
