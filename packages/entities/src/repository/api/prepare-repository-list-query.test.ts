import { QueryClient, QueryObserver } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';

import { REFRESH_OPTIONS } from '@docket/config/src/refresh/refresh-options';
import type { BackendApi } from '@docket/core/src/ports/backend-api';

import { prepareRepositoryListQuery, REPOSITORY_LIST_KEY } from './prepare-repository-list-query';

const ANSWER = { isRecorded: false, repositoryList: [] };

describe('prepareRepositoryListQuery', () => {
  it('asks the port, which can be stopped, and keeps the answer under its key', async () => {
    const fetchRepositoryList = vi.fn<BackendApi['fetchRepositoryList']>(async () => ANSWER);
    const queryClient = new QueryClient();

    await queryClient.query(prepareRepositoryListQuery({ fetchRepositoryList }));

    expect(queryClient.getQueryData(REPOSITORY_LIST_KEY)).toEqual(ANSWER);
    expect(fetchRepositoryList).toHaveBeenCalledExactlyOnceWith({
      signal: expect.any(AbortSignal),
    });
  });

  it('refreshes as every other screen does', () => {
    const query = prepareRepositoryListQuery({ fetchRepositoryList: async () => ANSWER });

    expect(query).toMatchObject(REFRESH_OPTIONS);
  });

  it('reports a failure at once, without retries of its own', async () => {
    const fetchRepositoryList = vi.fn<BackendApi['fetchRepositoryList']>(async () => {
      throw new Error('no answer');
    });
    const observer = new QueryObserver(
      new QueryClient(),
      prepareRepositoryListQuery({ fetchRepositoryList }),
    );

    const result = await observer.refetch();

    expect(result.isError).toBe(true);
    expect(fetchRepositoryList).toHaveBeenCalledOnce();
  });
});
