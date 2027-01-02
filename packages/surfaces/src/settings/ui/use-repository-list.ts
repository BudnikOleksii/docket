import { useQuery } from '@tanstack/react-query';
import { useNow } from 'use-intl';

import type { RepositoryListResponseDto } from '@docket/core/src/api-contract/types.gen';
import type { BackendApi } from '@docket/core/src/ports/backend-api';
import type { ApiProblem } from '@docket/core/src/primitives/api-problem/api-problem';
import { getApiProblem } from '@docket/core/src/primitives/api-problem/api-problem';
import { getLaterTime, getOldestReadAt } from '@docket/entities/src/item/lib/data-age';
import { prepareRepositoryListQuery } from '@docket/entities/src/repository/api/prepare-repository-list-query';

interface RepositoryListState {
  answer: RepositoryListResponseDto | undefined;
  readAt: Date | undefined;
  isError: boolean;
  /** Why the last request failed, if it did. */
  problem: ApiProblem;
  now: Date;
  tryAgain: () => void;
}

const CLOCK_INTERVAL_MS = 60_000;

export const useRepositoryList = (
  backendApi: Pick<BackendApi, 'fetchRepositoryList'>,
): RepositoryListState => {
  const clock = useNow({ updateInterval: CLOCK_INTERVAL_MS });
  const { data, dataUpdatedAt, error, isError, refetch } = useQuery(
    prepareRepositoryListQuery(backendApi),
  );

  const tryAgain = (): void => {
    void refetch({ cancelRefetch: false });
  };

  return {
    answer: data,
    readAt: data && getOldestReadAt(data.repositoryList),
    isError,
    problem: getApiProblem(error),
    now: getLaterTime(clock, dataUpdatedAt),
    tryAgain,
  };
};
