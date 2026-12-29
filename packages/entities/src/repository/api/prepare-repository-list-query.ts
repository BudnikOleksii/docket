import { queryOptions } from '@tanstack/react-query';

import { REFRESH_OPTIONS } from '@docket/config/src/refresh/refresh-options';
import type { BackendApi } from '@docket/core/src/ports/backend-api';

export const REPOSITORY_LIST_KEY = ['repository-list'];

export const prepareRepositoryListQuery = ({
  fetchRepositoryList,
}: Pick<BackendApi, 'fetchRepositoryList'>) =>
  queryOptions({
    queryKey: REPOSITORY_LIST_KEY,
    queryFn: async ({ signal }) => fetchRepositoryList({ signal }),
    ...REFRESH_OPTIONS,
  });
