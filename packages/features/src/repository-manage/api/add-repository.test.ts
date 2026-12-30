import { onlineManager, QueryObserver } from '@tanstack/react-query';
import { afterEach, describe, expect, it } from 'vitest';

import { prepareRepositoryListQuery } from '@docket/entities/src/repository/api/prepare-repository-list-query';

import {
  ALL_KEPT_LIST,
  DEMO,
  getItemKey,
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

const FIRST = 0;
const ONE_REQUEST = 1;
const TWO_REQUESTS = 2;
const TWO_NAMES = ['owner/other', 'owner/demo'];

const prepare = async () => {
  const server = new RepositoryServer([prepareEntry(OTHER)]);
  const tab = await prepareTab(server);
  const send = (repository = DEMO): void => {
    void addRepository({
      backendApi: server,
      queryClient: tab.queryClient,
      request: { ...repository, text: `${repository.owner}/${repository.name}` },
    });
  };

  return { ...tab, server, send };
};

type Tab = Awaited<ReturnType<typeof prepare>>;

/** A port whose answer comes when the test says so. */
const prepareHeldAnswer = <Answer>(answer: Answer) => {
  const heldList: ((answer: Answer) => void)[] = [];

  return {
    hold: async (): Promise<Answer> =>
      new Promise((resolve) => {
        heldList.push(resolve);
      }),
    release: async (): Promise<void> => {
      heldList.forEach((resolve) => {
        resolve(answer);
      });
      await waitForAnswers();
    },
  };
};

const addDuring = async ({ server, send }: Tab, release: () => Promise<void>): Promise<void> => {
  send();
  await waitForAnswers();
  server.endAdding();
  await waitForAnswers();
  await release();
};

afterEach(() => {
  onlineManager.setOnline(true);
});

describe('addRepository', () => {
  it('sends one request at a time, whatever the repository is', async () => {
    const { server, send } = await prepare();
    send();
    send();
    await waitForAnswers();
    send({ owner: 'owner', name: 'third' });
    await waitForAnswers();

    expect(server.addRepository).toHaveBeenCalledExactlyOnceWith(DEMO);
  });

  it('sends again when it is asked to after a failure', async () => {
    const { server, send } = await prepare();
    send();
    await waitForAnswers();
    server.failAdding(prepareRefusal());
    await waitForAnswers();
    send();
    await waitForAnswers();

    expect(server.addRepository).toHaveBeenCalledTimes(TWO_REQUESTS);
  });

  it('sends while the browser is offline, because the API is on this machine', async () => {
    const { server, send } = await prepare();
    onlineManager.setOnline(false);
    send();
    await waitForAnswers();

    expect(server.addRepository).toHaveBeenCalledOnce();
  });

  it('puts the entry of the answer into the list and forgets the queue, its items and the connection', async () => {
    const { server, send, getNameList, getKeptList, getConnectionList } = await prepare();
    send();
    await waitForAnswers();

    expect(getKeptList()).toEqual(ALL_KEPT_LIST);
    expect(getConnectionList()).toEqual([false, false]);

    server.addingList.at(FIRST)?.resolve(prepareEntry());
    await waitForAnswers();

    expect(getNameList()).toEqual(TWO_NAMES);
    expect(getKeptList()).toEqual(KEPT_WITHOUT_DEMO_LIST);
    expect(getConnectionList()).toEqual([true, true]);
  });

  it('takes the name of the answer and forgets the items of both names', async () => {
    const { server, send, getNameList, getKeptList, queryClient } = await prepare();
    const newKey = getItemKey({ owner: 'owner', name: 'new' });
    queryClient.setQueryData(newKey, 'an answer from before');
    send();
    await waitForAnswers();
    server.addingList.at(FIRST)?.resolve(prepareEntry({ name: 'new' }));
    await waitForAnswers();

    expect(getNameList()).toEqual(['owner/other', 'owner/new']);
    expect(getKeptList()).toEqual(KEPT_WITHOUT_DEMO_LIST);
    expect(queryClient.getQueryData(newKey)).toBeUndefined();
  });

  it('has the repository once when a refresh brought it before the answer', async () => {
    const { server, send, getNameList, queryClient } = await prepare();
    send();
    await waitForAnswers();
    server.repositoryList = [prepareEntry({ name: 'Demo', readAt: null }), prepareEntry(OTHER)];
    await queryClient.query({ ...prepareRepositoryListQuery(server), staleTime: 0 });

    expect(getNameList()).toEqual(['owner/Demo', 'owner/other']);

    server.addingList.at(FIRST)?.resolve(prepareEntry());
    await waitForAnswers();

    expect(getNameList()).toEqual(['owner/demo', 'owner/other']);
  });

  it('is not undone by an answer to an older request for the list', async () => {
    const tab = await prepare();
    const { hold, release } = prepareHeldAnswer(tab.server.getAnswer());
    tab.server.fetchRepositoryList.mockImplementationOnce(hold);
    const observer = new QueryObserver(tab.queryClient, prepareRepositoryListQuery(tab.server));
    const unsubscribe = observer.subscribe(() => undefined);
    void observer.refetch();
    await addDuring(tab, release);
    unsubscribe();

    expect(tab.getNameList()).toEqual(TWO_NAMES);
  });

  it('is not undone by such an answer without a page', async () => {
    const tab = await prepare();
    const { hold, release } = prepareHeldAnswer(tab.server.getAnswer());
    tab.server.fetchRepositoryList.mockImplementationOnce(hold);
    void tab.queryClient
      .query({ ...prepareRepositoryListQuery(tab.server), staleTime: 0 })
      .catch(() => undefined);
    await addDuring(tab, release);

    expect(tab.getNameList()).toEqual(TWO_NAMES);
  });

  it('leaves no answer to an older request for the queue', async () => {
    const tab = await prepare();
    const { hold, release } = prepareHeldAnswer('an old queue');
    void tab.queryClient
      .query({ queryKey: QUEUE_KEY, queryFn: hold, staleTime: 0 })
      .catch(() => undefined);
    await addDuring(tab, release);

    expect(tab.queryClient.getQueryData(QUEUE_KEY)).toBeUndefined();
  });

  it.each([
    { name: 'a refusal', refusal: prepareRefusal({ gitHubFailureCode: 'ACCESS_DENIED' }) },
    { name: 'no answer', refusal: undefined },
  ])('asks for the list after $name and keeps the rest', async ({ refusal }) => {
    const { server, send, getNameList, getKeptList, getConnectionList } = await prepare();
    send();
    await waitForAnswers();
    server.failAdding(refusal);
    await waitForAnswers();

    expect(server.fetchRepositoryList).toHaveBeenCalledTimes(TWO_REQUESTS);
    expect(server.addRepository).toHaveBeenCalledTimes(ONE_REQUEST);
    expect(getNameList()).toEqual(['owner/other']);
    expect(getKeptList()).toEqual(ALL_KEPT_LIST);
    expect(getConnectionList()).toEqual([false, false]);
  });
});
