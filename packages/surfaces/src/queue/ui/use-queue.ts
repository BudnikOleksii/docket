import { useQuery } from '@tanstack/react-query';
import { useNow, useTimeZone } from 'use-intl';

import type { QueueResponseDto } from '@docket/core/src/api-contract/types.gen';
import type { BackendApi } from '@docket/core/src/ports/backend-api';
import type { ApiProblem } from '@docket/core/src/primitives/api-problem/api-problem';
import { getApiProblem } from '@docket/core/src/primitives/api-problem/api-problem';
import { prepareQueueQuery } from '@docket/entities/src/item/api/prepare-queue-query';
import { getLaterTime, getOldestReadAt } from '@docket/entities/src/item/lib/data-age';

interface QueueState {
  queue: QueueResponseDto | undefined;
  readAt: Date | undefined;
  isError: boolean;
  /** Why the last request failed, if it did. */
  problem: ApiProblem;
  now: Date;
  timeZone: string;
  tryAgain: () => void;
}

const CLOCK_INTERVAL_MS = 60_000;
const FALLBACK_TIME_ZONE = 'UTC';

export const useQueue = (backendApi: Pick<BackendApi, 'fetchQueue'>): QueueState => {
  const clock = useNow({ updateInterval: CLOCK_INTERVAL_MS });
  const timeZone = useTimeZone() ?? FALLBACK_TIME_ZONE;
  const { data, dataUpdatedAt, error, isError, refetch } = useQuery(
    prepareQueueQuery({ backendApi, timeZone }),
  );

  const tryAgain = (): void => {
    void refetch({ cancelRefetch: false });
  };

  return {
    queue: data,
    readAt: data && getOldestReadAt(data.repositoryList),
    isError,
    problem: getApiProblem(error),
    now: getLaterTime(clock, dataUpdatedAt),
    timeZone,
    tryAgain,
  };
};
