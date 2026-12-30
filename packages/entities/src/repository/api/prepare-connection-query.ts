import { queryOptions } from '@tanstack/react-query';

import { REFRESH_OPTIONS } from '@docket/config/src/refresh/refresh-options';
import type { RepositoryName } from '@docket/config/src/repository/repository-name';
import type { BackendApi } from '@docket/core/src/ports/backend-api';

/** For a feature that changes the list: it makes every stored answer invalid. */
export const CONNECTION_KEY_START = ['connection'];

/**
 * The names of the list are a part of the key, so another list has another answer. There is no
 * interval: one answer is several requests to GitHub for each repository.
 */
export const prepareConnectionQuery = (
  { fetchConnection }: Pick<BackendApi, 'fetchConnection'>,
  repositoryList: readonly RepositoryName[],
) =>
  queryOptions({
    queryKey: [
      ...CONNECTION_KEY_START,
      ...repositoryList.map(({ owner, name }) => `${owner}/${name}`),
    ],
    queryFn: async ({ signal }) => fetchConnection({ signal }),
    ...REFRESH_OPTIONS,
    refetchInterval: false,
  });
