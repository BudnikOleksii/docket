import { onlineManager, QueryClient } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { SeenMarkAnswer, SeenMarkOptions } from '@docket/core/src/ports/backend-api';
import { getApiProblem } from '@docket/core/src/primitives/api-problem/api-problem';
import { prepareItemKey } from '@docket/entities/src/item/api/prepare-item-query';

import { ERROR_500 } from '../../../test/api-problems';
import { prepareMerged } from '../../../test/prepare-pull-request';
import { MARK_REFUSED } from '../lib/mark-changes';
import { getPendingMark, sendMark } from './send-mark';

const ADDRESS = { owner: 'owner', repo: 'supertool', number: '229' };
const QUESTION = { text: 'Is it fine?', heading: null, isTicked: false };
const NO_DELAY = 0;
const FIRST = 0;
const SECOND = 1;

const wait = async (): Promise<void> => {
  await new Promise((resolve) => {
    setTimeout(resolve, NO_DELAY);
  });
};

interface HeldAnswer {
  resolve: (answer: SeenMarkAnswer) => void;
  reject: (error: Error) => void;
}

/** An API that answers each request when the test says so. */
const prepareApi = () => {
  const requestList: string[] = [];
  const answerList: HeldAnswer[] = [];
  const prepareMethod =
    (method: string) =>
    async ({ itemKey }: SeenMarkOptions): Promise<SeenMarkAnswer> => {
      requestList.push(`${method} ${itemKey}`);

      return new Promise((resolve, reject) => {
        answerList.push({ resolve, reject });
      });
    };

  return {
    requestList,
    answerList,
    backendApi: { markSeen: prepareMethod('PUT'), unmarkSeen: prepareMethod('DELETE') },
  };
};

const prepare = () => {
  const queryClient = new QueryClient();
  const api = prepareApi();
  const queryKey = prepareItemKey(ADDRESS);
  queryClient.setQueryData(queryKey, {
    ...prepareMerged(),
    questionList: [
      { ...QUESTION, key: 'Q1' },
      { ...QUESTION, key: 'Q2' },
    ],
  });
  const send = async (itemKey: string, isSeen = true) =>
    sendMark({
      backendApi: api.backendApi,
      queryClient,
      mark: { ...ADDRESS, itemKey, isSeen },
    });
  const getTickedList = (): string[] =>
    queryClient
      .getQueryData<ReturnType<typeof prepareMerged>>(queryKey)
      ?.questionList.filter(({ isTicked }) => isTicked)
      .map(({ key }) => key) ?? [];

  return { ...api, queryClient, send, getTickedList };
};

afterEach(() => {
  onlineManager.setOnline(true);
});

describe('sendMark', () => {
  it('sends the changes of one question one after the other', async () => {
    const { send, requestList, answerList } = prepare();
    void send('Q1');
    void send('Q1', false);
    await wait();
    expect(requestList).toEqual(['PUT Q1']);

    answerList.at(FIRST)?.resolve(undefined);
    await wait();
    expect(requestList).toEqual(['PUT Q1', 'DELETE Q1']);
  });

  it('sends the second change also when the first one failed', async () => {
    const { send, requestList, answerList } = prepare();
    const first = send('Q1');
    void send('Q1', false);
    await wait();
    answerList.at(FIRST)?.reject(new Error('no answer'));

    await expect(first).resolves.toEqual(getApiProblem(undefined));
    await wait();
    expect(requestList).toEqual(['PUT Q1', 'DELETE Q1']);
  });

  it('sends the changes of two questions at the same time', async () => {
    const { send, requestList, answerList, getTickedList } = prepare();
    void send('Q1');
    const second = send('Q2');
    await wait();
    expect(requestList).toEqual(['PUT Q1', 'PUT Q2']);

    answerList.at(SECOND)?.resolve(undefined);
    await expect(second).resolves.toBeUndefined();
    expect(getTickedList()).toEqual(['Q2']);
  });

  it('sends while the browser is offline, because the API is on this machine', async () => {
    onlineManager.setOnline(false);
    const { send, requestList } = prepare();
    void send('Q1');
    await wait();

    expect(requestList).toEqual(['PUT Q1']);
  });

  it('does not try again, and asks for the state', async () => {
    const { send, requestList, answerList, queryClient, getTickedList } = prepare();
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    const answer = send('Q1');
    await wait();
    answerList.at(FIRST)?.reject(ERROR_500);

    await expect(answer).resolves.toEqual(ERROR_500.problem);
    expect(requestList).toEqual(['PUT Q1']);
    expect(getTickedList()).toEqual([]);
    expect(invalidate).toHaveBeenCalled();
  });

  it('says that the API has refused, and asks for the state', async () => {
    const { send, answerList, queryClient, getTickedList } = prepare();
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    const answer = send('Q1');
    await wait();
    answerList.at(FIRST)?.resolve({ code: 'KEY_NOT_KNOWN' });

    await expect(answer).resolves.toBe(MARK_REFUSED);
    expect(getTickedList()).toEqual([]);
    expect(invalidate).toHaveBeenCalled();
  });
});

describe('getPendingMark', () => {
  it('is the last one of this question, in any case of the address', async () => {
    const { send, queryClient } = prepare();
    void send('Q1');
    void send('Q1', false);
    void send('Q2');
    await wait();

    expect(
      getPendingMark(queryClient, { ...ADDRESS, owner: 'OWNER', itemKey: 'Q1' }),
    ).toMatchObject({ itemKey: 'Q1', isSeen: false });
  });

  it('is nothing after the answer', async () => {
    const { send, queryClient, answerList } = prepare();
    const answer = send('Q1');
    await wait();
    answerList.at(FIRST)?.resolve(undefined);
    await answer;

    expect(getPendingMark(queryClient, { ...ADDRESS, itemKey: 'Q1' })).toBeUndefined();
  });
});
