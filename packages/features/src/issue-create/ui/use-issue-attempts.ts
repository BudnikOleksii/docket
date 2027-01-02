import type { MutationState } from '@tanstack/react-query';

import { useMutationState } from '@tanstack/react-query';

import type { CreateIssueOptions, IssueAnswer } from '@docket/core/src/ports/backend-api';
import { getApiProblem } from '@docket/core/src/primitives/api-problem/api-problem';
import type { ItemAddress } from '@docket/entities/src/item/api/prepare-item-query';

import type { Attempt } from '../lib/get-issue-message';

import { prepareIssueFilters } from '../api/create-issue';

type StoredAttempt = MutationState<IssueAnswer, Error, CreateIssueOptions>;

const LAST = -1;

export interface SentIssue extends Attempt {
  title: string;
  body: string;
}

/** Gives the last attempt of this tab for a question or a row, also one that an earlier page sent. */
export const useIssueAttempts = (
  address: ItemAddress,
): ((itemKey: string) => SentIssue | undefined) => {
  const attemptList = useMutationState<StoredAttempt>({ filters: prepareIssueFilters(address) });

  return (itemKey) => {
    const attempt = attemptList.filter(({ variables }) => variables?.itemKey === itemKey).at(LAST);

    if (attempt?.variables === undefined) {
      return undefined;
    }

    const { status, variables, data, error } = attempt;

    return {
      title: variables.title,
      body: variables.body,
      isRunning: status === 'pending',
      isCreated: typeof data === 'number',
      refusal: typeof data === 'object' ? data : undefined,
      problem: getApiProblem(error),
    };
  };
};
