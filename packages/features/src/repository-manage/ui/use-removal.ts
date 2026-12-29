import type { MutationState } from '@tanstack/react-query';

import { useMutationState, useQueryClient } from '@tanstack/react-query';

import type { RepositoryName } from '@docket/config/src/repository/repository-name';
import { REPOSITORY_REFUSAL_CODE } from '@docket/config/src/repository/repository-refusal-code';
import type { BackendApi, RemoveRepositoryAnswer } from '@docket/core/src/ports/backend-api';

import { prepareRemovalKey } from '../api/attempts';
import { removeRepository } from '../api/remove-repository';

export interface UseRemovalOptions {
  backendApi: Pick<BackendApi, 'removeRepository'>;
  repository: RepositoryName;
}

export interface Removal {
  repository: RepositoryName;
  isRunning: boolean;
  /** Why the last attempt did not remove it. */
  failure: 'recordedData' | 'notKnown' | undefined;
  send: () => void;
}

type StoredRemoval = MutationState<RemoveRepositoryAnswer, Error, RepositoryName>;

const LAST = -1;

const getFailure = (removal: StoredRemoval | undefined): Removal['failure'] => {
  if (removal?.data?.code === REPOSITORY_REFUSAL_CODE.RecordedData) {
    return 'recordedData';
  }

  return removal?.status === 'error' || removal?.data !== undefined ? 'notKnown' : undefined;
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
