import { queryOptions } from '@tanstack/react-query';

import type { BackendApi } from '@docket/core/src/ports/backend-api';

import { REFRESH_OPTIONS } from './refresh-options';

interface PrepareQueueQueryOptions {
  backendApi: Pick<BackendApi, 'fetchQueue'>;
  timeZone: string;
}

const QUEUE_KEY = 'queue';

export const prepareQueueQuery = ({ backendApi, timeZone }: PrepareQueueQueryOptions) =>
  queryOptions({
    queryKey: [QUEUE_KEY, timeZone],
    queryFn: async ({ signal }) => backendApi.fetchQueue({ timeZone, signal }),
    // A queue that loads again has no height, so "back" could not lead to the same place.
    gcTime: Number.POSITIVE_INFINITY,
    ...REFRESH_OPTIONS,
  });
