import { QueryClient, QueryObserver } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { WHOLE_ROW_KEY } from '@docket/config/src/decision/whole-row-key';
import type {
  MergedItemResponseDto,
  QueueResponseDto,
} from '@docket/core/src/api-contract/types.gen';
import type { BackendApi } from '@docket/core/src/ports/backend-api';

import { applyMark } from './apply-mark';
import { prepareItemQuery } from './prepare-item-query';
import { prepareQueueQuery } from './prepare-queue-query';

const ADDRESS = { owner: 'owner', repo: 'supertool', number: '5' };
const PULL_REQUEST = {
  repository: { owner: 'owner', name: 'supertool' },
  number: 5,
  title: 'title',
  url: 'https://github.com/owner/supertool/pull/5',
  mergedAt: '2026-12-24T10:00:00Z',
};
const LONG_AGO = 1;
const FIRST = 0;
const LAST = -1;
const NO_DELAY = 0;
const TWO_REQUESTS = 2;
const TICKED_BEFORE = 1;
const TICKED_AFTER = 2;
const ISSUE_NUMBER = 232;

const prepareItem = (...tickList: boolean[]): MergedItemResponseDto => ({
  ...PULL_REQUEST,
  state: 'MERGED',
  mergeCommitSha: null,
  issueNumber: null,
  repository: { ...PULL_REQUEST.repository, readAt: '2026-12-24T13:00:00Z', failure: null },
  headSha: 'abc',
  headReview: null,
  storyReview: { state: 'NO_REVIEW', url: null, itemList: [] },
  fileCount: 1,
  lineCount: 1,
  reasonList: [{ code: 'MERGED_PAST_REVIEW' }],
  questionList: tickList.map((isTicked, index) => ({
    text: `Q${index}`,
    heading: null,
    key: `q${index}`,
    isTicked,
    issueNumber: null,
  })),
  changedSpecList: [],
  isSeen: false,
});

const ROW: QueueResponseDto['dayList'][number]['rowList'][number] = {
  ...PULL_REQUEST,
  reasonList: [
    { code: 'QUESTION_NOT_ANSWERED', questionCount: 3, tickedCount: 1, firstQuestion: 'Q0' },
  ],
};

const prepareQueue = (isQuiet = false): QueueResponseDto => ({
  repositoryList: [],
  waitingList: [],
  dayList: [
    {
      date: '2026-12-24',
      mergedCount: 1,
      rowList: isQuiet ? [] : [ROW],
      quietList: isQuiet ? [{ ...PULL_REQUEST, isSeen: true }] : [],
    },
  ],
});

const getQueueKey = (timeZone: string) =>
  prepareQueueQuery({ backendApi: { fetchQueue: async () => prepareQueue() }, timeZone }).queryKey;

const getItemKey = (address = ADDRESS) =>
  prepareItemQuery({ backendApi: { fetchItem: async () => prepareItem() }, ...address }).queryKey;

const getRowList = (queryClient: QueryClient, timeZone: string) =>
  queryClient.getQueryData(getQueueKey(timeZone))?.dayList.flatMap(({ rowList }) => rowList) ?? [];

const getTickedCount = (queryClient: QueryClient, timeZone = 'UTC'): number | undefined => {
  const [reason] = getRowList(queryClient, timeZone).flatMap(({ reasonList }) => reasonList);

  return reason?.code === 'QUESTION_NOT_ANSWERED' ? reason.tickedCount : undefined;
};

const checkIsQuiet = (queryClient: QueryClient, timeZone = 'UTC'): boolean =>
  queryClient
    .getQueryData(getQueueKey(timeZone))
    ?.dayList.some(({ quietList }) => quietList.some(({ isSeen }) => isSeen)) === true;

/** Nothing is answered before the test does it. */
const watchQueue = (queryClient: QueryClient, storedQueue?: QueueResponseDto) => {
  const answerList: ((queue: QueueResponseDto) => void)[] = [];
  const failList: ((error: Error) => void)[] = [];
  const fetchQueue = vi.fn<BackendApi['fetchQueue']>(
    async () =>
      new Promise((resolve, reject) => {
        answerList.push(resolve);
        failList.push(reject);
      }),
  );
  const options = prepareQueueQuery({ backendApi: { fetchQueue }, timeZone: 'UTC' });
  queryClient.setQueryData(options.queryKey, storedQueue, { updatedAt: LONG_AGO });
  const unsubscribe = new QueryObserver(queryClient, options).subscribe(() => undefined);

  return { answerList, failList, fetchQueue, unsubscribe };
};

const answerFirst = async <Answer>(
  answerList: ((answer: Answer) => void)[],
  answer: Answer,
): Promise<void> => {
  answerList.at(FIRST)?.(answer);
  await new Promise((resolve) => {
    setTimeout(resolve, NO_DELAY);
  });
};

describe('a tick', () => {
  it('is in the item and in the queue of every time zone, and both are not up to date', async () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(getItemKey(), prepareItem(true, false, false));
    queryClient.setQueryData(getQueueKey('UTC'), prepareQueue());
    queryClient.setQueryData(getQueueKey('Europe/Kyiv'), prepareQueue());
    await applyMark(queryClient, { ...ADDRESS, itemKey: 'q1', isSeen: true });

    expect(queryClient.getQueryData(getItemKey())).toEqual(prepareItem(true, true, false));
    expect(getTickedCount(queryClient)).toBe(TICKED_AFTER);
    expect(getTickedCount(queryClient, 'Europe/Kyiv')).toBe(TICKED_AFTER);
    expect(queryClient.getQueryState(getQueueKey('UTC'))?.isInvalidated).toBe(true);
    expect(queryClient.getQueryState(getItemKey())?.isInvalidated).toBe(true);
  });

  it('moves the row into the quiet line when it is the last one', async () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(getItemKey(), prepareItem(true, false));
    queryClient.setQueryData(getQueueKey('UTC'), prepareQueue());
    await applyMark(queryClient, { ...ADDRESS, itemKey: 'q1', isSeen: true });

    expect(checkIsQuiet(queryClient)).toBe(true);
  });

  it('with the number of an issue brings it to the question', async () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(getItemKey(), prepareItem(true, false, false));
    queryClient.setQueryData(getQueueKey('UTC'), prepareQueue());
    await applyMark(queryClient, {
      ...ADDRESS,
      itemKey: 'q1',
      isSeen: true,
      issueNumber: ISSUE_NUMBER,
    });

    expect(
      queryClient
        .getQueryData<MergedItemResponseDto>(getItemKey())
        ?.questionList.map(({ isTicked, issueNumber }) => ({ isTicked, issueNumber })),
    ).toEqual([
      { isTicked: true, issueNumber: null },
      { isTicked: true, issueNumber: ISSUE_NUMBER },
      { isTicked: false, issueNumber: null },
    ]);
    expect(getTickedCount(queryClient)).toBe(TICKED_AFTER);
  });

  it('finds the item when its address is written in another case', async () => {
    const queryClient = new QueryClient();
    const key = getItemKey({ ...ADDRESS, owner: 'OWNER', repo: 'SuperTool' });
    queryClient.setQueryData(key, prepareItem(false));
    await applyMark(queryClient, { ...ADDRESS, itemKey: 'q0', isSeen: true });

    expect(queryClient.getQueryData(key)).toEqual({ ...prepareItem(true), isSeen: true });
  });

  it('only asks again without a stored item, and does nothing without a queue', async () => {
    const queryClient = new QueryClient();
    const mark = { ...ADDRESS, itemKey: 'q0', isSeen: true };
    await applyMark(queryClient, mark);
    queryClient.setQueryData(getQueueKey('UTC'), prepareQueue());
    await applyMark(queryClient, mark);

    expect(getTickedCount(queryClient)).toBe(TICKED_BEFORE);
    expect(queryClient.getQueryState(getQueueKey('UTC'))?.isInvalidated).toBe(true);
  });

  describe('while the item and the queue are asked for', () => {
    const answerItemList: ((item: MergedItemResponseDto) => void)[] = [];
    const options = prepareItemQuery({
      backendApi: {
        fetchItem: async () =>
          new Promise((resolve) => {
            answerItemList.push(resolve);
          }),
      },
      ...ADDRESS,
    });

    const leaveList: (() => void)[] = [];

    afterEach(() => {
      leaveList.forEach((leave) => {
        leave();
      });
    });

    it('is not undone by the answers to older requests', async () => {
      const queryClient = new QueryClient();
      queryClient.setQueryData(options.queryKey, prepareItem(false), { updatedAt: LONG_AGO });
      leaveList.push(new QueryObserver(queryClient, options).subscribe(() => undefined));
      const { answerList, unsubscribe } = watchQueue(queryClient, prepareQueue());
      leaveList.push(unsubscribe);
      await applyMark(queryClient, { ...ADDRESS, itemKey: 'q0', isSeen: true });
      await answerFirst(answerItemList, prepareItem(false));
      await answerFirst(answerList, prepareQueue());

      expect(queryClient.getQueryData(options.queryKey)).toMatchObject({ isSeen: true });
      expect(checkIsQuiet(queryClient)).toBe(true);
    });
  });
});

describe('a mark of the whole row', () => {
  it('moves the row, also when the item was never opened', async () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(getQueueKey('UTC'), prepareQueue());
    await applyMark(queryClient, { ...ADDRESS, itemKey: WHOLE_ROW_KEY, isSeen: true });

    expect(checkIsQuiet(queryClient)).toBe(true);
  });

  it('with the number of an issue brings it to the item', async () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(getItemKey(), prepareItem());
    queryClient.setQueryData(getQueueKey('UTC'), prepareQueue());
    await applyMark(queryClient, {
      ...ADDRESS,
      itemKey: WHOLE_ROW_KEY,
      isSeen: true,
      issueNumber: ISSUE_NUMBER,
    });

    expect(queryClient.getQueryData(getItemKey())).toEqual({
      ...prepareItem(),
      isSeen: true,
      issueNumber: ISSUE_NUMBER,
    });
    expect(checkIsQuiet(queryClient)).toBe(true);
  });
});

describe('a mark while the queue is loaded for the first time', () => {
  it('is in the queue, because the request is sent again', async () => {
    const queryClient = new QueryClient();
    const { answerList, fetchQueue, unsubscribe } = watchQueue(queryClient);
    await applyMark(queryClient, { ...ADDRESS, itemKey: WHOLE_ROW_KEY, isSeen: true });
    expect(fetchQueue).toHaveBeenCalledTimes(TWO_REQUESTS);

    await answerFirst(answerList, prepareQueue());
    expect(queryClient.getQueryData(getQueueKey('UTC'))).toBeUndefined();

    answerList.at(LAST)?.(prepareQueue(true));
    await vi.waitFor(() => {
      expect(checkIsQuiet(queryClient)).toBe(true);
    });
    unsubscribe();
  });
});

describe('"Bring back"', () => {
  const BRING_BACK = { ...ADDRESS, itemKey: WHOLE_ROW_KEY, isSeen: false };

  it('takes back each tick of the item', async () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(getItemKey(), { ...prepareItem(true, true), isSeen: true });
    await applyMark(queryClient, BRING_BACK);

    expect(queryClient.getQueryData(getItemKey())).toEqual(prepareItem(false, false));
  });

  it('ends with the next answer of the queue, also when the queue is not shown', async () => {
    const queryClient = new QueryClient();
    const { answerList, fetchQueue, unsubscribe } = watchQueue(queryClient, prepareQueue(true));
    unsubscribe();
    const handleEnd = vi.fn<() => void>();
    const end = applyMark(queryClient, BRING_BACK).then(handleEnd);
    await vi.waitFor(() => {
      expect(fetchQueue).toHaveBeenCalledTimes(TWO_REQUESTS);
    });
    expect(handleEnd).not.toHaveBeenCalled();

    answerList.at(LAST)?.(prepareQueue());
    await end;
    expect(getTickedCount(queryClient)).toBe(TICKED_BEFORE);
  });

  it('also ends when the queue cannot be loaded', async () => {
    const queryClient = new QueryClient();
    const { failList, unsubscribe, fetchQueue } = watchQueue(queryClient, prepareQueue(true));
    const end = applyMark(queryClient, BRING_BACK);
    await vi.waitFor(() => {
      expect(fetchQueue).toHaveBeenCalledTimes(TWO_REQUESTS);
    });
    failList.at(LAST)?.(new Error('no answer'));
    await end;
    unsubscribe();

    expect(checkIsQuiet(queryClient)).toBe(true);
  });
});
