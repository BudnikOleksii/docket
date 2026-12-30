import { QueryClient, QueryObserver } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';

import { REFRESH_OPTIONS } from '@docket/config/src/refresh/refresh-options';
import type { BackendApi } from '@docket/core/src/ports/backend-api';

import { CONNECTION_KEY_START, prepareConnectionQuery } from './prepare-connection-query';

const ANSWER = { isRecorded: false, login: 'owner', failureCode: null, repositoryList: [] };
const DEMO = { owner: 'owner', name: 'demo' };
const OTHER = { owner: 'owner', name: 'other' };

const fetchAnswer: BackendApi['fetchConnection'] = async () => ANSWER;

const getKey = (repositoryList: (typeof DEMO)[]) =>
  prepareConnectionQuery({ fetchConnection: fetchAnswer }, repositoryList).queryKey;

describe('prepareConnectionQuery', () => {
  it('asks the port, which can be stopped', async () => {
    const fetchConnection = vi.fn(fetchAnswer);
    const queryClient = new QueryClient();

    expect(await queryClient.query(prepareConnectionQuery({ fetchConnection }, [DEMO]))).toEqual(
      ANSWER,
    );
    expect(fetchConnection).toHaveBeenCalledExactlyOnceWith({ signal: expect.any(AbortSignal) });
  });

  it('keeps an answer for each list of names, all under one start', () => {
    expect(getKey([DEMO])).toEqual([...CONNECTION_KEY_START, 'owner/demo']);
    expect(getKey([DEMO, OTHER])).toEqual([...CONNECTION_KEY_START, 'owner/demo', 'owner/other']);
    expect(getKey([])).toEqual(CONNECTION_KEY_START);
  });

  it('is as every other query, but it is not asked again and again', () => {
    expect(prepareConnectionQuery({ fetchConnection: fetchAnswer }, [DEMO])).toMatchObject({
      ...REFRESH_OPTIONS,
      refetchInterval: false,
    });
  });

  it('reports a failure at once, without retries of its own', async () => {
    const fetchConnection = vi.fn<BackendApi['fetchConnection']>(async () => {
      throw new Error('no answer');
    });
    const observer = new QueryObserver(
      new QueryClient(),
      prepareConnectionQuery({ fetchConnection }, [DEMO]),
    );

    const { isError } = await observer.refetch();

    expect(isError).toBe(true);
    expect(fetchConnection).toHaveBeenCalledOnce();
  });
});
