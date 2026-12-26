import { MutationObserver, onlineManager, QueryClient, QueryObserver } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { QueueResponseDto } from '@docket/core/src/api-contract/types.gen';
import type { ApprovalAnswer, BackendApi } from '@docket/core/src/ports/backend-api';
import { prepareItemQuery } from '@docket/entities/src/item/api/prepare-item-query';
import { prepareQueueQuery } from '@docket/entities/src/item/api/prepare-queue-query';

import { prepareApproveMutation, sendApproval } from './prepare-approve-mutation';

const HEAD_SHA = '0bf46d3116ff4eeddbb121e3c4e491e8f0200156';
const ADDRESS = { owner: 'owner', repo: 'supertool', number: '229' };
const CONFIRMED = { headSha: HEAD_SHA };
const REFUSED = {
  code: 'GITHUB_FAILED',
  headSha: null,
  labelState: 'NOT_SET',
  gitHubFailureCode: 'GITHUB_NOT_ANSWERING',
} as const;
const ITEM_ANSWER = { code: 'ITEM_NOT_KNOWN', repository: null } as const;
const BEFORE = 228;
const APPROVED = 229;
const FOLLOWING = 230;
const LATER = 231;
const LONG_AGO = 1;
const FIRST = 0;
const LAST = -1;
const ONCE = 1;
const TWO_REQUESTS = 2;

const getUrl = (number: number): string => `https://github.com/owner/supertool/pull/${number}`;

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

const prepareApproval = (
  approveItem: BackendApi['approveItem'] = async () => CONFIRMED,
  address = ADDRESS,
) => {
  const queryClient = new QueryClient();
  const observer = new MutationObserver(
    queryClient,
    prepareApproveMutation({ backendApi: { approveItem }, queryClient, ...address }),
  );

  return { queryClient, observer };
};

const getQueueKey = (timeZone: string) =>
  prepareQueueQuery({ backendApi: { fetchQueue: async () => prepareQueue() }, timeZone }).queryKey;

const getNumberList = (queryClient: QueryClient, timeZone = 'UTC') =>
  queryClient.getQueryData(getQueueKey(timeZone))?.waitingList.map(({ number }) => number);

afterEach(() => {
  onlineManager.setOnline(true);
});

describe('the request', () => {
  it('is sent once for two calls in the same tick, also when the machine is offline', async () => {
    onlineManager.setOnline(false);
    const approveItem = vi.fn<BackendApi['approveItem']>(async () => CONFIRMED);
    const { queryClient, observer } = prepareApproval(approveItem);
    const send = async (): Promise<void> => {
      await sendApproval({
        queryClient,
        address: ADDRESS,
        send: async () => observer.mutate(HEAD_SHA),
      });
    };
    await Promise.all([send(), send()]);

    expect(approveItem).toHaveBeenCalledExactlyOnceWith({ ...ADDRESS, headSha: HEAD_SHA });
  });

  it('is not repeated when it fails', async () => {
    const approveItem = vi.fn<BackendApi['approveItem']>(async () => {
      throw new Error('no answer');
    });
    const { observer } = prepareApproval(approveItem);

    await expect(observer.mutate(HEAD_SHA)).rejects.toThrow('no answer');
    expect(approveItem).toHaveBeenCalledOnce();
  });
});

describe('after a success', () => {
  it('the card is gone from every stored queue, and the next one is noted', async () => {
    const { queryClient, observer } = prepareApproval();
    queryClient.setQueryData(getQueueKey('UTC'), prepareQueue(BEFORE, APPROVED, FOLLOWING));
    queryClient.setQueryData(getQueueKey('Europe/Kyiv'), prepareQueue(APPROVED));

    expect(await observer.mutate(HEAD_SHA)).toEqual({
      isApproved: true,
      headSha: HEAD_SHA,
      nextFocus: { kind: 'CARD', url: getUrl(FOLLOWING) },
    });
    expect(getNumberList(queryClient)).toEqual([BEFORE, FOLLOWING]);
    expect(getNumberList(queryClient, 'Europe/Kyiv')).toEqual([]);
    expect(queryClient.getQueryState(getQueueKey('UTC'))?.isInvalidated).toBe(true);
  });

  it.each([
    { state: 'the last card', queue: prepareQueue(BEFORE, APPROVED), kind: 'HEADING' },
    { state: 'the only card', queue: prepareQueue(APPROVED), kind: 'HEADING' },
    { state: 'not in the queue', queue: prepareQueue(BEFORE), kind: 'HEADING' },
    { state: 'approved before the queue was loaded', queue: undefined, kind: 'FIRST_CARD' },
  ])('the focus goes to $kind when it is $state', async ({ queue, kind }) => {
    const { queryClient, observer } = prepareApproval();
    queryClient.setQueryData(getQueueKey('UTC'), queue);

    expect(await observer.mutate(HEAD_SHA)).toMatchObject({ nextFocus: { kind } });
  });

  it('finds the card when the address is written in another case', async () => {
    const { queryClient, observer } = prepareApproval(undefined, {
      ...ADDRESS,
      owner: 'OWNER',
      repo: 'SuperTool',
    });
    queryClient.setQueryData(getQueueKey('UTC'), prepareQueue(APPROVED));
    await observer.mutate(HEAD_SHA);

    expect(getNumberList(queryClient)).toEqual([]);
  });

  describe('while the queue is asked for', () => {
    const watchQueue = () => {
      const answerList: ((queue: QueueResponseDto) => void)[] = [];
      const fetchQueue = vi.fn<BackendApi['fetchQueue']>(
        async () =>
          new Promise((resolve) => {
            answerList.push(resolve);
          }),
      );
      const { queryClient, observer } = prepareApproval();
      const options = prepareQueueQuery({ backendApi: { fetchQueue }, timeZone: 'UTC' });
      queryClient.setQueryData(options.queryKey, prepareQueue(APPROVED, FOLLOWING), {
        updatedAt: LONG_AGO,
      });
      unsubscribe = new QueryObserver(queryClient, options).subscribe(() => undefined);

      return { queryClient, observer, fetchQueue, answerList };
    };

    let unsubscribe: (() => void) | undefined = undefined;

    afterEach(() => {
      unsubscribe?.();
    });

    it('the answer to an older request does not bring the card back', async () => {
      const { queryClient, observer, fetchQueue, answerList } = watchQueue();

      expect(fetchQueue).toHaveBeenCalledTimes(ONCE);

      await observer.mutate(HEAD_SHA);
      answerList.at(FIRST)?.(prepareQueue(APPROVED, FOLLOWING));
      await vi.waitFor(() => {
        expect(fetchQueue).toHaveBeenCalledTimes(TWO_REQUESTS);
      });

      expect(getNumberList(queryClient)).toEqual([FOLLOWING]);
    });

    it('the answer to the next request is taken', async () => {
      const { queryClient, observer, answerList } = watchQueue();
      await observer.mutate(HEAD_SHA);
      await vi.waitFor(() => {
        expect(answerList).toHaveLength(TWO_REQUESTS);
      });
      answerList.at(LAST)?.(prepareQueue(FOLLOWING, LATER));

      await vi.waitFor(() => {
        expect(getNumberList(queryClient)).toEqual([FOLLOWING, LATER]);
      });
    });
  });

  it('the answer of the page stays while the page is open, and goes with it', async () => {
    const { queryClient, observer } = prepareApproval();
    const options = prepareItemQuery({
      backendApi: { fetchItem: async () => ITEM_ANSWER },
      ...ADDRESS,
    });
    const page = new QueryObserver(queryClient, options);
    const unsubscribe = page.subscribe(() => undefined);
    await vi.waitFor(() => {
      expect(queryClient.getQueryData(options.queryKey)).toEqual(ITEM_ANSWER);
    });
    await observer.mutate(HEAD_SHA);

    expect(queryClient.getQueryData(options.queryKey)).toEqual(ITEM_ANSWER);

    unsubscribe();

    expect(queryClient.getQueryData(options.queryKey)).toBeUndefined();
  });

  it('the answer of a page that was left before is gone', async () => {
    const { queryClient, observer } = prepareApproval();
    const { queryKey } = prepareItemQuery({
      backendApi: { fetchItem: async () => ITEM_ANSWER },
      ...ADDRESS,
    });
    queryClient.setQueryData(queryKey, ITEM_ANSWER);
    await observer.mutate(HEAD_SHA);

    expect(queryClient.getQueryData(queryKey)).toBeUndefined();
  });
});

describe('after anything else', () => {
  it.each<{ state: string; approveItem: () => Promise<ApprovalAnswer> }>([
    { state: 'a refusal', approveItem: async () => REFUSED },
    {
      state: 'no answer',
      approveItem: async () => {
        throw new Error('no answer');
      },
    },
  ])('of $state the item is asked for again and the queue stays', async ({ approveItem }) => {
    const fetchItem = vi.fn<BackendApi['fetchItem']>(async () => ITEM_ANSWER);
    const { queryClient, observer } = prepareApproval(approveItem);
    queryClient.setQueryData(getQueueKey('UTC'), prepareQueue(APPROVED));
    const page = new QueryObserver(
      queryClient,
      prepareItemQuery({ backendApi: { fetchItem }, ...ADDRESS }),
    );
    const unsubscribe = page.subscribe(() => undefined);
    await vi.waitFor(() => {
      expect(page.getCurrentResult().isSuccess).toBe(true);
    });
    await observer.mutate(HEAD_SHA).catch(() => undefined);

    expect(fetchItem).toHaveBeenCalledTimes(TWO_REQUESTS);
    expect(getNumberList(queryClient)).toEqual([APPROVED]);
    unsubscribe();
  });

  it('of a refusal the answer has it', async () => {
    const { observer } = prepareApproval(async () => REFUSED);

    expect(await observer.mutate(HEAD_SHA)).toEqual({ isApproved: false, refusal: REFUSED });
  });
});
