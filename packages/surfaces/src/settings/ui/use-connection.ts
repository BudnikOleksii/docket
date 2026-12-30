import { useQuery } from '@tanstack/react-query';

import type { RepositoryName } from '@docket/config/src/repository/repository-name';
import type { ConnectionResponseDto } from '@docket/core/src/api-contract/types.gen';
import type { BackendApi } from '@docket/core/src/ports/backend-api';
import { prepareConnectionQuery } from '@docket/entities/src/repository/api/prepare-connection-query';

interface ConnectionState {
  /** Undefined until the first answer, and after a request that failed: an older one may be wrong. */
  answer: ConnectionResponseDto | undefined;
  isApiSilent: boolean;
  isChecking: boolean;
  checkAgain: () => void;
}

const NEVER = 0;

export const useConnection = (
  backendApi: Pick<BackendApi, 'fetchConnection'>,
  repositoryList: readonly RepositoryName[],
): ConnectionState => {
  const { data, isError, isFetching, errorUpdateCount, refetch } = useQuery(
    prepareConnectionQuery(backendApi, repositoryList),
  );
  // Without any answer, a query that is sent again after a failure is as before its first answer.
  const isApiSilent = isError || (data === undefined && errorUpdateCount > NEVER);

  const checkAgain = (): void => {
    void refetch({ cancelRefetch: false });
  };

  return {
    answer: isApiSilent ? undefined : data,
    isApiSilent,
    isChecking: isFetching,
    checkAgain,
  };
};
