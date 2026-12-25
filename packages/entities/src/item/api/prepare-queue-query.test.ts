import { onlineManager, QueryClient, QueryObserver } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { BackendApi } from '@docket/core/src/ports/backend-api';

import { prepareQueueQuery } from './prepare-queue-query';

const ANSWER = { repositoryList: [], waitingList: [], dayList: [] };
const TIME_ZONE = 'Europe/Kyiv';

describe('prepareQueueQuery', () => {
  afterEach(() => {
    onlineManager.setOnline(true);
  });

  it('asks the port for the queue of the time zone', async () => {
    const fetchQueue = vi.fn<BackendApi['fetchQueue']>(async () => ANSWER);

    const answer = await new QueryClient().query(
      prepareQueueQuery({ backendApi: { fetchQueue }, timeZone: TIME_ZONE }),
    );

    expect(answer).toEqual(ANSWER);
    expect(fetchQueue).toHaveBeenCalledExactlyOnceWith({
      timeZone: TIME_ZONE,
      signal: expect.any(AbortSignal),
    });
  });

  it('keeps the answers of two time zones apart', () => {
    const backendApi = { fetchQueue: async () => ANSWER };
    const [first, second] = [TIME_ZONE, 'UTC'].map(
      (timeZone) => prepareQueueQuery({ backendApi, timeZone }).queryKey,
    );

    expect(first).not.toEqual(second);
  });

  it('asks the port also when the machine is offline', async () => {
    onlineManager.setOnline(false);
    const fetchQueue = vi.fn<BackendApi['fetchQueue']>(async () => ANSWER);
    const observer = new QueryObserver(
      new QueryClient(),
      prepareQueueQuery({ backendApi: { fetchQueue }, timeZone: TIME_ZONE }),
    );

    const unsubscribe = observer.subscribe(() => undefined);

    await vi.waitFor(() => {
      expect(observer.getCurrentResult().data).toEqual(ANSWER);
    });
    unsubscribe();

    expect(fetchQueue).toHaveBeenCalledOnce();
  });

  it('reports a failure at once, without retries of its own', async () => {
    const fetchQueue = vi.fn<BackendApi['fetchQueue']>(async () => {
      throw new Error('no answer');
    });
    const observer = new QueryObserver(
      new QueryClient(),
      prepareQueueQuery({ backendApi: { fetchQueue }, timeZone: TIME_ZONE }),
    );

    const result = await observer.refetch();

    expect(result.isError).toBe(true);
    expect(fetchQueue).toHaveBeenCalledOnce();
  });
});
