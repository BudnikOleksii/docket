import type { MutationState } from '@tanstack/react-query';

import { useMutationState, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import type { RepositoryName } from '@docket/config/src/repository/repository-name';
import { parseRepositoryAddress } from '@docket/config/src/repository/repository-name';
import type { AddRepositoryAnswer, BackendApi } from '@docket/core/src/ports/backend-api';
import { getApiProblem } from '@docket/core/src/primitives/api-problem/api-problem';

import type { AddingRequest } from '../api/add-repository';
import type { Adding, FormState, TypedText } from '../lib/get-form-state';

import { addRepository } from '../api/add-repository';
import { LAST_ADDING_FILTERS } from '../api/attempts';
import { getFormState } from '../lib/get-form-state';

interface UseAddingOptions {
  backendApi: Pick<BackendApi, 'addRepository'>;
  /** What the API says is in the list. */
  repositoryList: readonly RepositoryName[];
}

interface AddingForm extends FormState {
  changeText: (text: string) => void;
  send: () => void;
}

type StoredAdding = MutationState<AddRepositoryAnswer, Error, AddingRequest>;

const LAST = -1;

const useLastAdding = (): Adding | undefined => {
  const stored = useMutationState<StoredAdding>({ filters: LAST_ADDING_FILTERS }).at(LAST);

  if (stored?.variables === undefined) {
    return undefined;
  }

  const { status, variables, data, error } = stored;

  return {
    ...variables,
    isRunning: status === 'pending',
    isAdded: data !== undefined && !('code' in data),
    refusal: data !== undefined && 'code' in data ? data : undefined,
    apiProblem: getApiProblem(error),
  };
};

export const useAdding = ({ backendApi, repositoryList }: UseAddingOptions): AddingForm => {
  const queryClient = useQueryClient();
  const adding = useLastAdding();
  const [typed, setTyped] = useState<TypedText>();
  const state = getFormState({ typed, adding, repositoryList });

  return {
    ...state,
    changeText: (text) => {
      const isTextOfFailure = adding?.isAdded === false && adding.text === text;
      // The text of a failure belongs to it, and goes away together with it.
      setTyped(isTextOfFailure ? undefined : { text, isRejected: false });
    },
    send: () => {
      const { text, running } = state;
      const repository = parseRepositoryAddress(text);

      if (running !== undefined) {
        return;
      }

      if (repository === undefined) {
        setTyped({ text, isRejected: true });

        return;
      }

      void addRepository({ backendApi, queryClient, request: { ...repository, text } });
      setTyped(undefined);
    },
  };
};
