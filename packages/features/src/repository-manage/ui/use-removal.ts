import type { MutationState } from '@tanstack/react-query';

import { useMutationState, useQueryClient } from '@tanstack/react-query';

import type { RepositoryName } from '@docket/config/src/repository/repository-name';
import type { BackendApi, RemoveRepositoryAnswer } from '@docket/core/src/ports/backend-api';
import type { ApiProblem } from '@docket/core/src/primitives/api-problem/api-problem';
import { getApiProblem } from '@docket/core/src/primitives/api-problem/api-problem';

import { prepareRemovalKey } from '../api/attempts';
import { removeRepository } from '../api/remove-repository';

export const RECORDED_DATA = 'recordedData';

export interface UseRemovalOptions {
  backendApi: Pick<BackendApi, 'removeRepository'>;
  repository: RepositoryName;
}

export interface Removal {
  repository: RepositoryName;
  isRunning: boolean;
  /** Why the last attempt did not remove it. With a problem nobody knows whether it did. */
  failure: ApiProblem | typeof RECORDED_DATA | undefined;
  send: () => void;
}

type StoredRemoval = MutationState<RemoveRepositoryAnswer, Error, RepositoryName>;

const LAST = -1;

const getFailure = (removal: StoredRemoval | undefined): Removal['failure'] => {
  // A success has no data, and the only refusal is this one.
  if (removal?.data !== undefined) {
    return RECORDED_DATA;
  }

  return removal?.status === 'error' ? getApiProblem(removal.error) : undefined;
};

/** The removal of one repository of the list, also one that an earlier page sent. */
export const useRemoval = ({ backendApi, repository }: UseRemovalOptions): Removal => {
  const queryClient = useQueryClient();
  const removal = useMutationState<StoredRemoval>({
    filters: { mutationKey: prepareRemovalKey(repository), exact: true },
  }).at(LAST);

  return {
    repository,
    isRunning: removal?.status === 'pending',
    failure: getFailure(removal),
    send: () => {
      const { owner, name } = repository;
      void removeRepository({ backendApi, queryClient, repository: { owner, name } });
    },
  };
};
