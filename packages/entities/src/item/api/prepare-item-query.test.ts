import { onlineManager, QueryClient, QueryObserver } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { BackendApi } from '@docket/core/src/ports/backend-api';

import { prepareItemQuery } from './prepare-item-query';

const ANSWER = { code: 'ITEM_NOT_KNOWN', repository: null } as const;
const ITEM = { owner: 'owner', repo: 'demo', number: '5' };
const ALMOST_MINUTE_MS = 59_000;
const REST_MS = 1000;
const TWO_REQUESTS = 2;

const observe = (fetchItem: BackendApi['fetchItem']) =>
  new QueryObserver(new QueryClient(), prepareItemQuery({ backendApi: { fetchItem }, ...ITEM }));

describe('prepareItemQuery', () => {
  afterEach(() => {
    onlineManager.setOnline(true);
    vi.useRealTimers();
  });

  it('asks the port for the item, also when the machine is offline', async () => {
    onlineManager.setOnline(false);
    const fetchItem = vi.fn<BackendApi['fetchItem']>(async () => ANSWER);
    const observer = observe(fetchItem);
    const unsubscribe = observer.subscribe(() => undefined);

    await vi.waitFor(() => {
      expect(observer.getCurrentResult().data).toEqual(ANSWER);
    });
    unsubscribe();

    expect(fetchItem).toHaveBeenCalledExactlyOnceWith({
      ...ITEM,
      signal: expect.any(AbortSignal),
    });
  });

  it('asks again once a minute', async () => {
    vi.useFakeTimers();
    const fetchItem = vi.fn<BackendApi['fetchItem']>(async () => ANSWER);
    const unsubscribe = observe(fetchItem).subscribe(() => undefined);
    await vi.advanceTimersByTimeAsync(ALMOST_MINUTE_MS);

    expect(fetchItem).toHaveBeenCalledOnce();

    await vi.advanceTimersByTimeAsync(REST_MS);
    unsubscribe();

    expect(fetchItem).toHaveBeenCalledTimes(TWO_REQUESTS);
  });

  it('keeps the answers of two items apart', () => {
    const backendApi = { fetchItem: async () => ANSWER };
    const keyList = [ITEM, { ...ITEM, number: '6' }, { ...ITEM, repo: 'other' }].map((item) =>
      JSON.stringify(prepareItemQuery({ backendApi, ...item }).queryKey),
    );

    expect(new Set(keyList).size).toBe(keyList.length);
  });

  it('reports a failure at once, without retries of its own', async () => {
    const fetchItem = vi.fn<BackendApi['fetchItem']>(async () => {
      throw new Error('no answer');
    });
    const result = await observe(fetchItem).refetch();

    expect(result.isError).toBe(true);
    expect(fetchItem).toHaveBeenCalledOnce();
  });
});
