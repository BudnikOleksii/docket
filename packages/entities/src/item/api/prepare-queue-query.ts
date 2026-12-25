import { queryOptions } from '@tanstack/react-query';

import type { BackendApi } from '@docket/core/src/ports/backend-api';

interface PrepareQueueQueryOptions {
  backendApi: BackendApi;
  timeZone: string;
}

const QUEUE_KEY = 'queue';
const REFRESH_INTERVAL_MS = 60_000;

export const prepareQueueQuery = ({ backendApi, timeZone }: PrepareQueueQueryOptions) =>
  queryOptions({
    queryKey: [QUEUE_KEY, timeZone],
    queryFn: async ({ signal }) => backendApi.fetchQueue({ timeZone, signal }),
    staleTime: REFRESH_INTERVAL_MS,
    refetchInterval: REFRESH_INTERVAL_MS,
    networkMode: 'always',
    retry: false,
  });
