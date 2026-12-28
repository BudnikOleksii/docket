import { onlineManager, QueryClient } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { WHOLE_ROW_KEY } from '@docket/config/src/decision/whole-row-key';
import type { MergedItemResponseDto } from '@docket/core/src/api-contract/types.gen';
import type { CreateIssueOptions, IssueAnswer } from '@docket/core/src/ports/backend-api';
import { prepareItemKey } from '@docket/entities/src/item/api/prepare-item-query';

import { prepareMerged } from '../../../test/prepare-pull-request';
import { createIssue, prepareIssueFilters } from './create-issue';

const ADDRESS = { owner: 'owner', repo: 'supertool', number: '229' };
const QUESTION = { text: 'Is it fine?', heading: null, isTicked: false, issueNumber: null };
const ISSUE_NUMBER = 232;
const NO_DELAY = 0;
const FIRST = 0;
const SECOND = 1;
const LAST = -1;

const REFUSAL = {
  code: 'GITHUB_FAILED',
  issueState: 'NOT_CREATED',
  issueNumber: null,
  gitHubFailureCode: 'ACCESS_DENIED',
} as const;

const wait = async (): Promise<void> => {
  await new Promise((resolve) => {
    setTimeout(resolve, NO_DELAY);
  });
};

interface HeldAnswer {
  resolve: (answer: IssueAnswer) => void;
  reject: (error: Error) => void;
}

/** An API that answers each request when the test says so, and no page. */
const prepare = () => {
  const queryClient = new QueryClient();
  const requestList: CreateIssueOptions[] = [];
  const answerList: HeldAnswer[] = [];
  const queryKey = prepareItemKey(ADDRESS);
  queryClient.setQueryData(queryKey, {
    ...prepareMerged(),
    questionList: [
      { ...QUESTION, key: 'Q1' },
      { ...QUESTION, key: 'Q2' },
    ],
  });
  const send = (itemKey: string, address = ADDRESS): void => {
    void createIssue({
      backendApi: {
        createIssue: async (options) => {
          requestList.push(options);

          return new Promise((resolve, reject) => {
            answerList.push({ resolve, reject });
          });
        },
      },
      queryClient,
      request: { ...address, itemKey, title: 'Title', body: 'Text' },
    });
  };
  const getItem = () => queryClient.getQueryData<MergedItemResponseDto>(queryKey);
  const getLastAttempt = () =>
    queryClient.getMutationCache().findAll(prepareIssueFilters(ADDRESS)).at(LAST)?.state;

  return { queryClient, requestList, answerList, send, getItem, getLastAttempt };
};

afterEach(() => {
  onlineManager.setOnline(true);
});

describe('createIssue', () => {
  it('sends one request for one key, also for an address in another case', async () => {
    const { send, requestList } = prepare();
    send('Q1');
    send('Q1');
    await wait();
    send('Q1', { ...ADDRESS, owner: 'OWNER' });
    await wait();

    expect(requestList).toEqual([{ ...ADDRESS, itemKey: 'Q1', title: 'Title', body: 'Text' }]);
  });

  it('sends the requests of two keys side by side', async () => {
    const { send, requestList, answerList, getItem } = prepare();
    send('Q1');
    send('Q2');
    await wait();
    expect(requestList.map(({ itemKey }) => itemKey)).toEqual(['Q1', 'Q2']);

    answerList.at(SECOND)?.resolve(ISSUE_NUMBER);
    await wait();
    expect(getItem()?.questionList).toEqual([
      { ...QUESTION, key: 'Q1' },
      { ...QUESTION, key: 'Q2', isTicked: true, issueNumber: ISSUE_NUMBER },
    ]);
  });

  it('brings the number of a whole row to the item, which is then seen', async () => {
    const { send, answerList, getItem } = prepare();
    send(WHOLE_ROW_KEY);
    await wait();
    expect(getItem()).toMatchObject({ isSeen: false, issueNumber: null });

    answerList.at(FIRST)?.resolve(ISSUE_NUMBER);
    await wait();
    expect(getItem()).toMatchObject({ isSeen: true, issueNumber: ISSUE_NUMBER });
  });

  it('sends while the browser is offline, because the API is on this machine', async () => {
    onlineManager.setOnline(false);
    const { send, requestList } = prepare();
    send('Q1');
    await wait();

    expect(requestList).toHaveLength(SECOND);
  });

  it.each<{ name: string; end: (answer: HeldAnswer | undefined) => void; attempt: object }>([
    {
      name: 'a refusal',
      end: (answer) => answer?.resolve(REFUSAL),
      attempt: { status: 'success', data: REFUSAL },
    },
    {
      name: 'no answer',
      end: (answer) => answer?.reject(new Error('no answer')),
      attempt: { status: 'error', data: undefined },
    },
  ])('keeps the attempt after $name, asks for the state and sends nothing', async (testCase) => {
    const { send, queryClient, requestList, answerList, getItem, getLastAttempt } = prepare();
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    send('Q1');
    await wait();
    testCase.end(answerList.at(FIRST));
    await wait();

    expect(getLastAttempt()).toMatchObject(testCase.attempt);
    expect(requestList).toHaveLength(SECOND);
    expect(getItem()?.questionList).toEqual([
      { ...QUESTION, key: 'Q1' },
      { ...QUESTION, key: 'Q2' },
    ]);
    expect(invalidate).toHaveBeenCalled();
  });

  it('sends again when it is asked to after a failure', async () => {
    const { send, requestList, answerList } = prepare();
    send('Q1');
    await wait();
    answerList.at(FIRST)?.resolve(REFUSAL);
    await wait();
    send('Q1');
    await wait();

    expect(requestList.map(({ itemKey }) => itemKey)).toEqual(['Q1', 'Q1']);
  });
});
