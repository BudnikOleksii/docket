import { QueryClient, QueryObserver } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';

import type { QueueResponseDto } from '@docket/core/src/api-contract/types.gen';
import type { BackendApi } from '@docket/core/src/ports/backend-api';

import { leaveQueue } from './leave-queue';
import { prepareItemQuery } from './prepare-item-query';
import { prepareQueueQuery } from './prepare-queue-query';

const ADDRESS = { owner: 'owner', repo: 'supertool', number: '230' };
const ITEM_ANSWER = { code: 'ITEM_NOT_KNOWN', repository: null } as const;
const BEFORE = 229;
const DECIDED = 230;
const FOLLOWING = 231;
const LONG_AGO = 1;
const FIRST = 0;
const TWO_REQUESTS = 2;

const getUrl = (number: number): string => `https://github.com/owner/supertool/issues/${number}`;

const prepareQueue = (...numberList: number[]): QueueResponseDto => ({
  repositoryList: [],
  dayList: [],
  waitingList: numberList.map((number) => ({
    repository: { owner: 'Owner', name: 'supertool' },
    number,
    title: 'title',
    url: getUrl(number),
    waitingSince: '2026-12-24T12:53:00Z',
    reason: { code: 'QUESTION_TO_ANSWER' },
  })),
});

const getQueueKey = (timeZone: string) =>
  prepareQueueQuery({ backendApi: { fetchQueue: async () => prepareQueue() }, timeZone }).queryKey;

const getNumberList = (queryClient: QueryClient, timeZone = 'UTC') =>
  queryClient.getQueryData(getQueueKey(timeZone))?.waitingList.map(({ number }) => number);

const ITEM_OPTIONS = prepareItemQuery({
  backendApi: { fetchItem: async () => ITEM_ANSWER },
  ...ADDRESS,
});

/** Nothing is answered before the test does it. */
const prepareWaitingQueue = () => {
  const answerList: ((queue: QueueResponseDto) => void)[] = [];
  const fetchQueue = vi.fn<BackendApi['fetchQueue']>(
    async () =>
      new Promise((resolve) => {
        answerList.push(resolve);
      }),
  );

  return { answerList, fetchQueue };
};

describe('the card', () => {
  it('is gone from the queue of every time zone, which is asked for again', async () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(getQueueKey('UTC'), prepareQueue(BEFORE, DECIDED, FOLLOWING));
    queryClient.setQueryData(getQueueKey('Europe/Kyiv'), prepareQueue(DECIDED));

    expect(await leaveQueue(queryClient, ADDRESS)).toEqual({
      kind: 'CARD',
      url: getUrl(FOLLOWING),
    });
    expect(getNumberList(queryClient)).toEqual([BEFORE, FOLLOWING]);
    expect(getNumberList(queryClient, 'Europe/Kyiv')).toEqual([]);
    expect(queryClient.getQueryState(getQueueKey('UTC'))?.isInvalidated).toBe(true);
  });

  it('is found when the address is written in another case', async () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(getQueueKey('UTC'), prepareQueue(DECIDED));
    await leaveQueue(queryClient, { ...ADDRESS, owner: 'OWNER', repo: 'SuperTool' });

    expect(getNumberList(queryClient)).toEqual([]);
  });

  it('does not come back with the answer to an older request', async () => {
    const queryClient = new QueryClient();
    const { answerList, fetchQueue } = prepareWaitingQueue();
    const options = prepareQueueQuery({ backendApi: { fetchQueue }, timeZone: 'UTC' });
    queryClient.setQueryData(options.queryKey, prepareQueue(DECIDED), { updatedAt: LONG_AGO });
    const unsubscribe = new QueryObserver(queryClient, options).subscribe(() => undefined);
    await leaveQueue(queryClient, ADDRESS);
    answerList.at(FIRST)?.(prepareQueue(DECIDED));
    await vi.waitFor(() => {
      expect(fetchQueue).toHaveBeenCalledTimes(TWO_REQUESTS);
    });
    unsubscribe();

    expect(getNumberList(queryClient)).toEqual([]);
  });
});

describe('the next focus', () => {
  it.each([
    { state: 'the last card', queue: prepareQueue(BEFORE, DECIDED), kind: 'HEADING' },
    { state: 'not in the queue', queue: prepareQueue(BEFORE), kind: 'HEADING' },
    { state: 'decided before the queue was loaded', queue: undefined, kind: 'FIRST_CARD' },
  ])('is $kind when the item is $state', async ({ queue, kind }) => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(getQueueKey('UTC'), queue);

    expect(await leaveQueue(queryClient, ADDRESS)).toEqual({ kind });
  });
});

describe('the stored answer of the item', () => {
  it('stays while its page is open, and goes with it', async () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(ITEM_OPTIONS.queryKey, ITEM_ANSWER);
    const unsubscribe = new QueryObserver(queryClient, ITEM_OPTIONS).subscribe(() => undefined);
    await leaveQueue(queryClient, ADDRESS);

    expect(queryClient.getQueryData(ITEM_OPTIONS.queryKey)).toEqual(ITEM_ANSWER);

    unsubscribe();

    expect(queryClient.getQueryData(ITEM_OPTIONS.queryKey)).toBeUndefined();
  });

  it('is gone at once when the page was left before', async () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(ITEM_OPTIONS.queryKey, ITEM_ANSWER);
    await leaveQueue(queryClient, ADDRESS);

    expect(queryClient.getQueryData(ITEM_OPTIONS.queryKey)).toBeUndefined();
  });
});
