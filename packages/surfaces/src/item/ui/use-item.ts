import { useQuery } from '@tanstack/react-query';
import { useNow } from 'use-intl';

import type { CheckedRepositoryDto } from '@docket/core/src/api-contract/types.gen';
import type { BackendApi, ItemAnswer } from '@docket/core/src/ports/backend-api';
import type { ApiProblem } from '@docket/core/src/primitives/api-problem/api-problem';
import { getApiProblem } from '@docket/core/src/primitives/api-problem/api-problem';
import { prepareItemQuery } from '@docket/entities/src/item/api/prepare-item-query';
import { getLaterTime, getOldestReadAt } from '@docket/entities/src/item/lib/data-age';

interface UseItemOptions {
  backendApi: Pick<BackendApi, 'fetchItem'>;
  owner: string;
  repo: string;
  number: string;
}

interface ItemState {
  answer: ItemAnswer | undefined;
  repository: CheckedRepositoryDto | null;
  readAt: Date | undefined;
  isError: boolean;
  /** Why the last request failed, if it did. */
  problem: ApiProblem;
  now: Date;
  tryAgain: () => void;
}

const CLOCK_INTERVAL_MS = 60_000;

export const useItem = (options: UseItemOptions): ItemState => {
  const clock = useNow({ updateInterval: CLOCK_INTERVAL_MS });
  const { data, dataUpdatedAt, error, isError, refetch } = useQuery(prepareItemQuery(options));
  const repository = data?.repository ?? null;

  const tryAgain = (): void => {
    void refetch({ cancelRefetch: false });
  };

  return {
    answer: data,
    repository,
    readAt: repository === null ? undefined : getOldestReadAt([repository]),
    isError,
    problem: getApiProblem(error),
    now: getLaterTime(clock, dataUpdatedAt),
    tryAgain,
  };
};
