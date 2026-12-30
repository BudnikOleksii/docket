import type { QueryClient } from '@tanstack/react-query';

import { QueryObserver } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';

import { prepareRepositoryListQuery } from '@docket/entities/src/repository/api/prepare-repository-list-query';

import {
  ALL_KEPT_LIST,
  DEMO,
  KEPT_WITHOUT_DEMO_LIST,
  OTHER,
  prepareEntry,
  prepareRefusal,
  prepareTab,
  QUEUE_KEY,
  RepositoryServer,
  waitForAnswers,
} from '../../../test/prepare-repositories';
import { addRepository } from './add-repository';
import { LAST_ADDING_FILTERS, settleAttempts } from './attempts';
import { removeRepository } from './remove-repository';

const TWO_REQUESTS = 2;
const NO_ANSWER = new Error('no answer');
const THIRD = { owner: 'owner', name: 'third' };

const getAttemptList = (queryClient: QueryClient): unknown[] =>
  queryClient
    .getMutationCache()
    .getAll()
    .map(({ state }) => state.variables);

const fetchList = async (queryClient: QueryClient, server: RepositoryServer): Promise<void> => {
  await queryClient.query({ ...prepareRepositoryListQuery(server), staleTime: 0 });
};

const prepare = async (nameList: (typeof DEMO)[]) => {
  const server = new RepositoryServer(nameList.map((name) => prepareEntry(name)));
  const tab = await prepareTab(server);
  const { queryClient } = tab;

  return {
    ...tab,
    server,
    failAdding: async (repository = DEMO): Promise<void> => {
      const text = `${repository.owner}/${repository.name}`;
      void addRepository({ backendApi: server, queryClient, request: { ...repository, text } });
      await waitForAnswers();
      server.failAdding();
      await waitForAnswers();
    },
    failRemoval: async (refusal?: ReturnType<typeof prepareRefusal>): Promise<void> => {
      void removeRepository({ backendApi: server, queryClient, repository: DEMO });
      await waitForAnswers();
      server.failRemoval(refusal);
      await waitForAnswers();
    },
  };
};

describe('an adding that is not known', () => {
  it('is settled by the first list after it, without a page', async () => {
    const { server, queryClient, failAdding, getNameList, getKeptList, getConnectionList } =
      await prepare([OTHER]);
    server.fetchRepositoryList.mockImplementationOnce(async () => {
      server.repositoryList = [prepareEntry(OTHER), prepareEntry({ name: 'Demo' })];

      return server.getAnswer();
    });
    await failAdding();

    expect(getNameList()).toEqual(['owner/other', 'owner/Demo']);
    expect(getKeptList()).toEqual(KEPT_WITHOUT_DEMO_LIST);
    expect(getConnectionList()).toEqual([true, true]);
    expect(getAttemptList(queryClient)).toEqual([]);
  });

  it('keeps everything until a list has the repository', async () => {
    const { queryClient, failAdding, getKeptList, getConnectionList } = await prepare([OTHER]);
    await failAdding();
    settleAttempts(queryClient);

    expect(getKeptList()).toEqual(ALL_KEPT_LIST);
    expect(getConnectionList()).toEqual([false, false]);
    expect(getAttemptList(queryClient)).toEqual([{ ...DEMO, text: 'owner/demo' }]);
  });

  it('is settled once by a later list', async () => {
    const { server, queryClient, failAdding, getKeptList } = await prepare([OTHER]);
    await failAdding();
    server.repositoryList = [prepareEntry(OTHER), prepareEntry()];
    await fetchList(queryClient, server);
    settleAttempts(queryClient);

    expect(getKeptList()).toEqual(KEPT_WITHOUT_DEMO_LIST);
    expect(getAttemptList(queryClient)).toEqual([]);

    queryClient.setQueryData(QUEUE_KEY, 'a new answer');
    settleAttempts(queryClient);

    expect(queryClient.getQueryData(QUEUE_KEY)).toBe('a new answer');
  });

  it('is settled behind a newer attempt, which stays', async () => {
    const { server, queryClient, failAdding, getKeptList } = await prepare([OTHER]);
    await failAdding();
    await failAdding(THIRD);
    server.repositoryList = [prepareEntry(OTHER), prepareEntry()];
    await fetchList(queryClient, server);
    settleAttempts(queryClient);

    expect(getAttemptList(queryClient)).toEqual([{ ...THIRD, text: 'owner/third' }]);
    expect(getKeptList()).toEqual(KEPT_WITHOUT_DEMO_LIST);
  });

  it('does not show an older one again when it is settled', async () => {
    const { server, queryClient, failAdding } = await prepare([OTHER]);
    await failAdding(THIRD);
    await failAdding();
    server.repositoryList = [prepareEntry(OTHER), prepareEntry()];
    await fetchList(queryClient, server);
    settleAttempts(queryClient);

    expect(getAttemptList(queryClient)).toEqual([{ ...THIRD, text: 'owner/third' }]);
    expect(queryClient.getMutationCache().findAll(LAST_ADDING_FILTERS)).toEqual([]);
  });

  it('is settled also when the page goes away while the list is asked for', async () => {
    const { server, queryClient, failAdding, getKeptList } = await prepare([OTHER]);
    const observer = new QueryObserver(queryClient, prepareRepositoryListQuery(server));
    const unsubscribe = observer.subscribe(() => undefined);
    server.fetchRepositoryList.mockImplementationOnce(
      async ({ signal } = {}) =>
        new Promise((_resolve, reject) => {
          signal?.addEventListener('abort', () => {
            reject(NO_ANSWER);
          });
        }),
    );
    await failAdding();
    server.repositoryList = [prepareEntry(OTHER), prepareEntry()];
    unsubscribe();
    await waitForAnswers();

    expect(getKeptList()).toEqual(KEPT_WITHOUT_DEMO_LIST);
  });
});

describe('a removal that failed', () => {
  it.each([
    { name: 'without an answer', refusal: undefined },
    { name: 'with a refusal', refusal: prepareRefusal({ code: 'RECORDED_DATA' }) },
  ])('$name is settled by the first list after it, without a page', async ({ refusal }) => {
    const { server, queryClient, failRemoval, getNameList, getKeptList, getConnectionList } =
      await prepare([DEMO, OTHER]);
    server.fetchRepositoryList.mockImplementationOnce(async () => {
      server.repositoryList = [prepareEntry(OTHER)];

      return server.getAnswer();
    });
    await failRemoval(refusal);

    expect(getNameList()).toEqual(['owner/other']);
    expect(getKeptList()).toEqual(KEPT_WITHOUT_DEMO_LIST);
    expect(getConnectionList()).toEqual([true, true]);
    expect(getAttemptList(queryClient)).toEqual([]);
  });

  it('keeps everything until a list does not have the repository', async () => {
    const { queryClient, failRemoval, getKeptList } = await prepare([DEMO, OTHER]);
    await failRemoval();
    settleAttempts(queryClient);

    expect(getAttemptList(queryClient)).toEqual([DEMO]);
    expect(getKeptList()).toEqual(ALL_KEPT_LIST);
  });

  it('is settled by a later list, with every older attempt for the repository', async () => {
    const { server, queryClient, failRemoval, getKeptList } = await prepare([DEMO, OTHER]);
    await failRemoval();
    await failRemoval();
    server.repositoryList = [prepareEntry(OTHER)];
    await fetchList(queryClient, server);
    settleAttempts(queryClient);

    expect(getAttemptList(queryClient)).toEqual([]);
    expect(getKeptList()).toEqual(KEPT_WITHOUT_DEMO_LIST);
  });

  it('stays when the list cannot be asked for', async () => {
    const { server, queryClient, failRemoval, getKeptList } = await prepare([DEMO, OTHER]);
    server.fetchRepositoryList.mockRejectedValue(NO_ANSWER);
    await failRemoval();

    expect(server.fetchRepositoryList).toHaveBeenCalledTimes(TWO_REQUESTS);
    expect(getAttemptList(queryClient)).toEqual([DEMO]);
    expect(getKeptList()).toEqual(ALL_KEPT_LIST);
  });
});
