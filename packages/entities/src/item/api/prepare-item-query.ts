import { queryOptions } from '@tanstack/react-query';

import type { BackendApi } from '@docket/core/src/ports/backend-api';

import { REFRESH_OPTIONS } from './refresh-options';

interface PrepareItemQueryOptions {
  backendApi: Pick<BackendApi, 'fetchItem'>;
  owner: string;
  repo: string;
  number: string;
}

const ITEM_KEY = 'item';

export const prepareItemQuery = ({ backendApi, owner, repo, number }: PrepareItemQueryOptions) =>
  queryOptions({
    queryKey: [ITEM_KEY, owner, repo, number],
    queryFn: async ({ signal }) => backendApi.fetchItem({ owner, repo, number, signal }),
    ...REFRESH_OPTIONS,
  });
