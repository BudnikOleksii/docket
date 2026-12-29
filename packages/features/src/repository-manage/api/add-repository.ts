import type { QueryClient } from '@tanstack/react-query';

import { MutationObserver, mutationOptions } from '@tanstack/react-query';

import type { RepositoryName } from '@docket/config/src/repository/repository-name';
import type { AddRepositoryAnswer, BackendApi } from '@docket/core/src/ports/backend-api';

import { ADDING_MUTATION_KEY, askAgainAfterFailure, replaceAddings } from './attempts';
import { applyAdding } from './stored-answers';

export interface AddingRequest extends RepositoryName {
  /** As it was typed. */
  text: string;
}

interface AddRepositoryOptions {
  backendApi: Pick<BackendApi, 'addRepository'>;
  queryClient: QueryClient;
  request: AddingRequest;
}

const NOTHING = 0;

const prepareAddingMutation = ({
  backendApi,
  queryClient,
}: Omit<AddRepositoryOptions, 'request'>) =>
  mutationOptions({
    mutationKey: ADDING_MUTATION_KEY,
    networkMode: 'always',
    retry: false,
    // The page reads the last attempt from here for as long as the tab is open.
    gcTime: Number.POSITIVE_INFINITY,
    mutationFn: async ({ owner, name }: AddingRequest): Promise<AddRepositoryAnswer> => {
      const answer = await backendApi.addRepository({ owner, name });

      if (!('code' in answer)) {
        await applyAdding(queryClient, { repository: { owner, name }, entry: answer });
      }

      return answer;
    },
  });

/**
 * Sends one request, or none while one runs. It asks the cache and not the screen, which knows of a
 * click only after it was drawn. What has to happen also after the page went away is here.
 */
export const addRepository = async (options: AddRepositoryOptions): Promise<void> => {
  const { queryClient, request } = options;

  if (queryClient.isMutating({ mutationKey: ADDING_MUTATION_KEY }) !== NOTHING) {
    return;
  }

  replaceAddings(queryClient);
  const observer = new MutationObserver(queryClient, prepareAddingMutation(options));
  const answer = await observer.mutate(request).catch(() => undefined);

  if (answer === undefined || 'code' in answer) {
    await askAgainAfterFailure(queryClient);
  }
};
