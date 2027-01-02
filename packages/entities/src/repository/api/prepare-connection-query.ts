import type { Query, QueryClient } from '@tanstack/react-query';

import { queryOptions } from '@tanstack/react-query';

import { REFRESH_OPTIONS } from '@docket/config/src/refresh/refresh-options';
import type { RepositoryName } from '@docket/config/src/repository/repository-name';
import type { BackendApi } from '@docket/core/src/ports/backend-api';
import type { ApiProblem } from '@docket/core/src/primitives/api-problem/api-problem';
import { getApiProblem } from '@docket/core/src/primitives/api-problem/api-problem';

/** For a feature that changes the list: it makes every stored answer invalid. */
export const CONNECTION_KEY_START = ['connection'];

/** TanStack Query forgets the error of a query without an answer as soon as it is sent again. */
const problemByQuery = new WeakMap<Query, ApiProblem>();

const findQuery = (client: QueryClient, queryKey: readonly unknown[]): Query | undefined =>
  client.getQueryCache().find({ queryKey, exact: true });

/** Why the last failed request for a connection failed, also while it is sent again. */
export const getConnectionProblem = (
  client: QueryClient,
  queryKey: readonly unknown[],
): ApiProblem | undefined => {
  const query = findQuery(client, queryKey);

  return query && problemByQuery.get(query);
};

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
    queryFn: async ({ client, queryKey, signal }) => {
      try {
        return await fetchConnection({ signal });
      } catch (error) {
        const query = findQuery(client, queryKey);

        if (query !== undefined && !signal.aborted) {
          problemByQuery.set(query, getApiProblem(error));
        }

        throw error;
      }
    },
    ...REFRESH_OPTIONS,
    refetchInterval: false,
  });
