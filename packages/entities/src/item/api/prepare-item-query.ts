import type { QueryKey } from '@tanstack/react-query';

import { queryOptions } from '@tanstack/react-query';

import { REFRESH_OPTIONS } from '@docket/config/src/refresh/refresh-options';
import type { BackendApi } from '@docket/core/src/ports/backend-api';

/** As it is in the address of the page. */
export interface ItemAddress {
  owner: string;
  repo: string;
  number: string;
}

interface PrepareItemQueryOptions extends ItemAddress {
  backendApi: Pick<BackendApi, 'fetchItem'>;
}

const ITEM_KEY = 'item';

export const prepareItemKey = ({ owner, repo, number }: ItemAddress): string[] => [
  ITEM_KEY,
  owner,
  repo,
  number,
];

const getComparableKey = (queryKey: QueryKey): string => queryKey.join('/').toLowerCase();

/** Finds the stored answers of an item whatever the case of their address is. */
export const prepareItemFilters = (address: ItemAddress) => ({
  queryKey: [ITEM_KEY],
  predicate: ({ queryKey }: { queryKey: QueryKey }): boolean =>
    getComparableKey(queryKey) === getComparableKey(prepareItemKey(address)),
});

/** Finds the stored answers of every item of a repository, whatever the case of their address is. */
export const prepareRepositoryItemFilters = ({ owner, repo }: Omit<ItemAddress, 'number'>) => ({
  queryKey: [ITEM_KEY],
  predicate: ({ queryKey }: { queryKey: QueryKey }): boolean =>
    getComparableKey(queryKey).startsWith(getComparableKey([ITEM_KEY, owner, repo, ''])),
});

export const prepareItemQuery = ({ backendApi, owner, repo, number }: PrepareItemQueryOptions) =>
  queryOptions({
    queryKey: prepareItemKey({ owner, repo, number }),
    queryFn: async ({ signal }) => backendApi.fetchItem({ owner, repo, number, signal }),
    ...REFRESH_OPTIONS,
  });
