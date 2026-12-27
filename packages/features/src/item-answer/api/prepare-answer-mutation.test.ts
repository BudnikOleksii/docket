import { MutationObserver, onlineManager, QueryClient, QueryObserver } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { CommentRefusalDto, QueueResponseDto } from '@docket/core/src/api-contract/types.gen';
import type { BackendApi } from '@docket/core/src/ports/backend-api';
import { prepareItemQuery } from '@docket/entities/src/item/api/prepare-item-query';
import { prepareQueueQuery } from '@docket/entities/src/item/api/prepare-queue-query';

import { prepareAnswerDrafts } from '../lib/answer-drafts';
import { prepareAnswerMutation, sendAnswer } from './prepare-answer-mutation';

type CommentOnItem = BackendApi['commentOnItem'];

const ADDRESS = { owner: 'owner', repo: 'supertool', number: '230' };
const TEXT = ' Yes.\n\nGo on. ';
const REQUEST = { body: TEXT, resume: true };
const ITEM_ANSWER = { code: 'ITEM_NOT_KNOWN', repository: null } as const;
const ANSWERED = 230;
const FOLLOWING = 231;
const TWO_REQUESTS = 2;

const prepareRefusal = (commentState: CommentRefusalDto['commentState']): CommentRefusalDto => ({
  code: 'GITHUB_FAILED',
  commentState,
  labelState: 'SET',
  gitHubFailureCode: 'GITHUB_NOT_ANSWERING',
});

const failWithoutAnswer: CommentOnItem = async () => {
  throw new Error('no answer');
};

const getUrl = (number: number): string => `https://github.com/owner/supertool/issues/${number}`;

const QUEUE: QueueResponseDto = {
  repositoryList: [],
  dayList: [],
  waitingList: [ANSWERED, FOLLOWING].map((number) => ({
    repository: { owner: 'owner', name: 'supertool' },
    number,
    title: 'title',
    url: getUrl(number),
    waitingSince: '2026-12-24T12:53:00Z',
    reason: { code: 'QUESTION_TO_ANSWER' },
  })),
};
const { queryKey: QUEUE_KEY } = prepareQueueQuery({
  backendApi: { fetchQueue: async () => QUEUE },
  timeZone: 'UTC',
});

/** The queue is stored and the text is typed. */
const prepareAnswer = (commentOnItem: CommentOnItem = async () => ({ isResumed: true })) => {
  const queryClient = new QueryClient();
  const drafts = prepareAnswerDrafts();
  drafts.set(ADDRESS, TEXT);
  queryClient.setQueryData(QUEUE_KEY, QUEUE);
  const observer = new MutationObserver(
    queryClient,
    prepareAnswerMutation({ backendApi: { commentOnItem }, queryClient, drafts, ...ADDRESS }),
  );

  return {
    queryClient,
    observer,
    getDraft: () => drafts.get(ADDRESS),
    getNumberList: () =>
      queryClient
        .getQueryData<QueueResponseDto>(QUEUE_KEY)
        ?.waitingList.map(({ number }) => number),
  };
};

afterEach(() => {
  onlineManager.setOnline(true);
});

describe('the request', () => {
  it('is sent once for two calls in the same tick, also when the machine is offline', async () => {
    onlineManager.setOnline(false);
    const commentOnItem = vi.fn<CommentOnItem>(async () => ({ isResumed: true }));
    const { queryClient, observer } = prepareAnswer(commentOnItem);
    const send = async (): Promise<void> => {
      await sendAnswer({
        queryClient,
        address: ADDRESS,
        send: async () => observer.mutate(REQUEST),
      });
    };
    await Promise.all([send(), send()]);

    expect(commentOnItem).toHaveBeenCalledExactlyOnceWith({ ...ADDRESS, ...REQUEST });
  });

  it('is not repeated when it fails', async () => {
    const commentOnItem = vi.fn(failWithoutAnswer);
    const { observer } = prepareAnswer(commentOnItem);

    await expect(observer.mutate(REQUEST)).rejects.toThrow('no answer');
    expect(commentOnItem).toHaveBeenCalledOnce();
  });
});

describe('after a success', () => {
  it('the card, the text and the stored item are gone, and the next card is noted', async () => {
    const { queryClient, observer, getDraft, getNumberList } = prepareAnswer();
    const { queryKey } = prepareItemQuery({
      backendApi: { fetchItem: async () => ITEM_ANSWER },
      ...ADDRESS,
    });
    queryClient.setQueryData(queryKey, ITEM_ANSWER);

    expect(await observer.mutate(REQUEST)).toEqual({
      isDone: true,
      isResumed: true,
      nextFocus: { kind: 'CARD', url: getUrl(FOLLOWING) },
    });
    expect(getNumberList()).toEqual([FOLLOWING]);
    expect(getDraft()).toBe('');
    expect(queryClient.getQueryData(queryKey)).toBeUndefined();
  });

  it('only about the label, a new text stays', async () => {
    const { observer, getDraft, getNumberList } = prepareAnswer();
    await observer.mutate({ body: null, resume: true });

    expect(getDraft()).toBe(TEXT);
    expect(getNumberList()).toEqual([FOLLOWING]);
  });
});

describe('after anything else', () => {
  it.each<{ state: string; commentOnItem: CommentOnItem; text: string }>([
    { state: 'POSTED', commentOnItem: async () => prepareRefusal('POSTED'), text: '' },
    { state: 'NOT_POSTED', commentOnItem: async () => prepareRefusal('NOT_POSTED'), text: TEXT },
    { state: 'NOT_KNOWN', commentOnItem: async () => prepareRefusal('NOT_KNOWN'), text: TEXT },
    { state: 'no answer', commentOnItem: failWithoutAnswer, text: TEXT },
  ])('the card stays and the text is "$text" with $state', async ({ commentOnItem, text }) => {
    const { observer, getDraft, getNumberList } = prepareAnswer(commentOnItem);
    await observer.mutate(REQUEST).catch(() => undefined);

    expect(getDraft()).toBe(text);
    expect(getNumberList()).toEqual([ANSWERED, FOLLOWING]);
  });

  it.each<{ state: string; commentOnItem: CommentOnItem }>([
    { state: 'a refusal', commentOnItem: async () => prepareRefusal('NOT_POSTED') },
    { state: 'no answer', commentOnItem: failWithoutAnswer },
  ])('the item is asked for again with $state', async ({ commentOnItem }) => {
    const fetchItem = vi.fn<BackendApi['fetchItem']>(async () => ITEM_ANSWER);
    const { queryClient, observer } = prepareAnswer(commentOnItem);
    const page = new QueryObserver(
      queryClient,
      prepareItemQuery({ backendApi: { fetchItem }, ...ADDRESS }),
    );
    const unsubscribe = page.subscribe(() => undefined);
    await vi.waitFor(() => {
      expect(page.getCurrentResult().isSuccess).toBe(true);
    });
    await observer.mutate(REQUEST).catch(() => undefined);

    expect(fetchItem).toHaveBeenCalledTimes(TWO_REQUESTS);
    unsubscribe();
  });
});
