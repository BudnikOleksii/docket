import { QueryClient, QueryObserver } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';

import { REFRESH_OPTIONS } from '@docket/config/src/refresh/refresh-options';
import type { BackendApi } from '@docket/core/src/ports/backend-api';

import { ERROR_500, NOT_READABLE } from '../../../test/api-problems';
import {
  CONNECTION_KEY_START,
  getConnectionProblem,
  prepareConnectionQuery,
} from './prepare-connection-query';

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

const waitForever = async (): Promise<never> => new Promise(() => undefined);

/** As the adapter does it when its caller gives up. */
const waitForStop: BackendApi['fetchConnection'] = async ({ signal } = {}) =>
  new Promise((_resolve, reject) => {
    signal?.addEventListener('abort', () => {
      reject(new Error('stopped'));
    });
  });

const prepareObserver = (fetchConnection: BackendApi['fetchConnection']) => {
  const queryClient = new QueryClient();
  const query = prepareConnectionQuery({ fetchConnection }, [DEMO]);

  return {
    queryClient,
    observer: new QueryObserver(queryClient, query),
    getProblem: () => getConnectionProblem(queryClient, query.queryKey),
  };
};

describe('getConnectionProblem', () => {
  it('is the one of the last failed request, also while the next one runs', async () => {
    const fetchConnection = vi
      .fn<BackendApi['fetchConnection']>(waitForever)
      .mockRejectedValueOnce(ERROR_500)
      .mockRejectedValueOnce(NOT_READABLE);
    const { queryClient, observer, getProblem } = prepareObserver(fetchConnection);

    expect(getProblem()).toBeUndefined();

    await observer.refetch();
    expect(getProblem()).toEqual(ERROR_500.problem);

    await observer.refetch();
    void observer.refetch();
    expect(queryClient.getQueryCache().getAll()).toMatchObject([
      { state: { error: null, fetchStatus: 'fetching' } },
    ]);
    expect(getProblem()).toEqual(NOT_READABLE.problem);
  });

  it('is not the one of a request that was stopped, or of another list', async () => {
    const { queryClient, observer, getProblem } = prepareObserver(waitForStop);
    const request = observer.refetch();
    await queryClient.cancelQueries();
    await request;

    expect(getProblem()).toBeUndefined();

    const other = prepareObserver(async () => {
      throw ERROR_500;
    });
    await other.observer.refetch();
    const { queryKey } = prepareConnectionQuery({ fetchConnection: waitForStop }, [OTHER]);

    expect(getConnectionProblem(other.queryClient, queryKey)).toBeUndefined();
  });
});
