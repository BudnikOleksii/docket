import type { QueryClient } from '@tanstack/react-query';

import { MutationObserver, mutationOptions } from '@tanstack/react-query';

import type { RepositoryName } from '@docket/config/src/repository/repository-name';
import type { BackendApi, RemoveRepositoryAnswer } from '@docket/core/src/ports/backend-api';

import { askAgainAfterFailure, prepareRemovalKey } from './attempts';
import { applyRemoval } from './stored-answers';

interface RemoveRepositoryOptions {
  backendApi: Pick<BackendApi, 'removeRepository'>;
  queryClient: QueryClient;
  repository: RepositoryName;
}

const NOTHING = 0;

const prepareRemovalMutation = ({ backendApi, queryClient, repository }: RemoveRepositoryOptions) =>
  mutationOptions({
    mutationKey: prepareRemovalKey(repository),
    networkMode: 'always',
    retry: false,
    // The page reads the attempts from here for as long as the tab is open.
    gcTime: Number.POSITIVE_INFINITY,
    mutationFn: async ({ owner, name }: RepositoryName): Promise<RemoveRepositoryAnswer> => {
      const refusal = await backendApi.removeRepository({ owner, name });

      if (refusal === undefined) {
        await applyRemoval(queryClient, { owner, name });
      }

      return refusal;
    },
  });

/** Sends one request, or none while one for the same repository runs. */
export const removeRepository = async (options: RemoveRepositoryOptions): Promise<void> => {
  const { queryClient, repository } = options;
  const mutation = prepareRemovalMutation(options);

  if (queryClient.isMutating({ mutationKey: mutation.mutationKey, exact: true }) !== NOTHING) {
    return;
  }

  const observer = new MutationObserver(queryClient, mutation);
  const isRemoved = await observer.mutate(repository).then(
    (refusal) => refusal === undefined,
    () => false,
  );

  if (!isRemoved) {
    await askAgainAfterFailure(queryClient);
  }
};
