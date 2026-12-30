import { onlineManager } from '@tanstack/react-query';
import { afterEach, describe, expect, it } from 'vitest';

import {
  ALL_KEPT_LIST,
  DEMO,
  KEPT_WITHOUT_DEMO_LIST,
  OTHER,
  prepareEntry,
  prepareRefusal,
  prepareTab,
  RepositoryServer,
  waitForAnswers,
} from '../../../test/prepare-repositories';
import { removeRepository } from './remove-repository';

const FIRST = 0;
const TWO_REQUESTS = 2;
const TWO_NAMES = ['owner/demo', 'owner/other'];

const prepare = async () => {
  const server = new RepositoryServer([prepareEntry(), prepareEntry(OTHER)]);
  const tab = await prepareTab(server);
  const send = (repository = DEMO): void => {
    void removeRepository({ backendApi: server, queryClient: tab.queryClient, repository });
  };

  return { ...tab, server, send };
};

afterEach(() => {
  onlineManager.setOnline(true);
});

describe('removeRepository', () => {
  it('sends one request for a repository in any case, and those of two side by side', async () => {
    const { server, send } = await prepare();
    send();
    send();
    await waitForAnswers();
    send({ owner: 'OWNER', name: 'Demo' });
    send(OTHER);
    await waitForAnswers();

    expect(server.removeRepository.mock.calls).toEqual([[DEMO], [OTHER]]);
  });

  it('sends while the browser is offline, because the API is on this machine', async () => {
    const { server, send } = await prepare();
    onlineManager.setOnline(false);
    send();
    await waitForAnswers();

    expect(server.removeRepository).toHaveBeenCalledOnce();
  });

  it('takes the entry out of the list and forgets the queue, its items and the connection', async () => {
    const { server, send, getNameList, getKeptList, getConnectionList } = await prepare();
    send({ owner: 'Owner', name: 'DEMO' });
    await waitForAnswers();

    expect(getNameList()).toEqual(TWO_NAMES);
    expect(getKeptList()).toEqual(ALL_KEPT_LIST);

    server.removalList.at(FIRST)?.resolve(undefined);
    await waitForAnswers();

    expect(getNameList()).toEqual(['owner/other']);
    expect(getKeptList()).toEqual(KEPT_WITHOUT_DEMO_LIST);
    expect(getConnectionList()).toEqual([true, true]);
  });

  it.each([
    { name: 'a refusal', refusal: prepareRefusal({ code: 'RECORDED_DATA' }) },
    { name: 'no answer', refusal: undefined },
  ])('asks for the list after $name and keeps everything', async ({ refusal }) => {
    const { server, send, getNameList, getKeptList, getConnectionList } = await prepare();
    send();
    await waitForAnswers();
    server.failRemoval(refusal);
    await waitForAnswers();

    expect(server.fetchRepositoryList).toHaveBeenCalledTimes(TWO_REQUESTS);
    expect(getNameList()).toEqual(TWO_NAMES);
    expect(getKeptList()).toEqual(ALL_KEPT_LIST);
    expect(getConnectionList()).toEqual([false, false]);
  });
});
