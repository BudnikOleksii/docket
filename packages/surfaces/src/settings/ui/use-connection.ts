import { useQuery, useQueryClient } from '@tanstack/react-query';

import type { RepositoryName } from '@docket/config/src/repository/repository-name';
import type { ConnectionResponseDto } from '@docket/core/src/api-contract/types.gen';
import type { BackendApi } from '@docket/core/src/ports/backend-api';
import type { ApiProblem } from '@docket/core/src/primitives/api-problem/api-problem';
import { getApiProblem } from '@docket/core/src/primitives/api-problem/api-problem';
import {
  getConnectionProblem,
  prepareConnectionQuery,
} from '@docket/entities/src/repository/api/prepare-connection-query';

interface ConnectionState {
  /** Undefined until the first answer, and after a request that failed: an older one may be wrong. */
  answer: ConnectionResponseDto | undefined;
  /** Of the last request that failed, also while the connection is checked again. */
  problem: ApiProblem | undefined;
  isChecking: boolean;
  checkAgain: () => void;
}

const NEVER = 0;

export const useConnection = (
  backendApi: Pick<BackendApi, 'fetchConnection'>,
  repositoryList: readonly RepositoryName[],
): ConnectionState => {
  const queryClient = useQueryClient();
  const query = prepareConnectionQuery(backendApi, repositoryList);
  const { data, error, isError, isFetching, errorUpdateCount, refetch } = useQuery(query);
  // Without any answer, a query that is sent again after a failure is as before its first answer.
  const hasFailed = isError || (data === undefined && errorUpdateCount > NEVER);

  const problem = hasFailed
    ? (getConnectionProblem(queryClient, query.queryKey) ?? getApiProblem(error))
    : undefined;

  const checkAgain = (): void => {
    void refetch({ cancelRefetch: false });
  };

  return {
    answer: hasFailed ? undefined : data,
    problem,
    isChecking: isFetching,
    checkAgain,
  };
};
