import { queryOptions } from '@tanstack/react-query';

import { REFRESH_OPTIONS } from '@docket/config/src/refresh/refresh-options';
import type { BackendApi } from '@docket/core/src/ports/backend-api';

interface PrepareQueueQueryOptions {
  backendApi: Pick<BackendApi, 'fetchQueue'>;
  timeZone: string;
}

const QUEUE_KEY = 'queue';

/** Of the stored queue of every time zone. */
export const QUEUE_KEY_START = [QUEUE_KEY];

export const prepareQueueQuery = ({ backendApi, timeZone }: PrepareQueueQueryOptions) =>
  queryOptions({
    queryKey: [...QUEUE_KEY_START, timeZone],
    queryFn: async ({ signal }) => backendApi.fetchQueue({ timeZone, signal }),
    // A queue that loads again has no height, so "back" could not lead to the same place.
    gcTime: Number.POSITIVE_INFINITY,
    ...REFRESH_OPTIONS,
  });
