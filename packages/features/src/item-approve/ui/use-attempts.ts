import type { MutationState } from '@tanstack/react-query';

import { useMutationState } from '@tanstack/react-query';
import { useEffect, useEffectEvent, useState } from 'react';

import { APPROVAL_REFUSAL_CODE } from '@docket/config/src/decision/approval-refusal-code';
import type { LabelState } from '@docket/config/src/decision/label-state';
import type { ApprovalRefusalDto } from '@docket/core/src/api-contract/types.gen';
import type { ApiProblem } from '@docket/core/src/primitives/api-problem/api-problem';
import { getApiProblem } from '@docket/core/src/primitives/api-problem/api-problem';
import type { ItemAddress } from '@docket/entities/src/item/api/prepare-item-query';

import type { ApproveResult } from '../api/prepare-approve-mutation';
import type { Move } from '../lib/get-approve-state';

import { prepareApproveKey } from '../api/prepare-approve-mutation';

type Attempt = MutationState<ApproveResult, Error, string>;

type Success = Extract<ApproveResult, { isApproved: true }>;

export interface Failure {
  /** The commit that was not approved. */
  headSha: string;
  /** Without it nobody knows what happened. */
  refusal: ApprovalRefusalDto | undefined;
  /** Why there is no refusal. */
  problem: ApiProblem;
}

interface UseAttemptsOptions {
  address: ItemAddress;
  onApproved: (result: Success) => void;
}

interface Attempts {
  runningSha: string | undefined;
  movedRefusal: Move | undefined;
  /** What the last attempt said about the label, when it was refused because the head had moved. */
  movedLabelState: LabelState | undefined;
  /** Of the last attempt, when it failed for another reason. */
  failure: Failure | undefined;
}

const LAST = -1;
const NEXT = 1;

const getSuccess = (attempt: Attempt | undefined): Success | undefined =>
  attempt?.data?.isApproved === true ? attempt.data : undefined;

const getRefusal = (attempt: Attempt | undefined): ApprovalRefusalDto | undefined =>
  attempt?.data?.isApproved === false ? attempt.data.refusal : undefined;

const getMovedRefusal = (attempt: Attempt | undefined): Move | undefined => {
  const refusal = getRefusal(attempt);

  return attempt?.variables !== undefined &&
    refusal?.code === APPROVAL_REFUSAL_CODE.HeadMoved &&
    refusal.headSha !== null
    ? { readSha: attempt.variables, newSha: refusal.headSha }
    : undefined;
};

const getFailure = (attempt: Attempt | undefined): Failure | undefined => {
  const refusal = getRefusal(attempt);
  const hasFailed = attempt?.status === 'error' || refusal !== undefined;

  return attempt?.variables !== undefined && hasFailed && getMovedRefusal(attempt) === undefined
    ? { headSha: attempt.variables, refusal, problem: getApiProblem(attempt.error) }
    : undefined;
};

const getAttemptListSinceSuccess = (attemptList: Attempt[]): Attempt[] =>
  attemptList.slice(
    attemptList.map((attempt) => getSuccess(attempt) !== undefined).lastIndexOf(true) + NEXT,
  );

/** The success of the attempt that was running while this page was open. An older one opens nothing. */
const useFollowedSuccess = (lastAttempt: Attempt | undefined): Success | undefined => {
  const [followedAt, setFollowedAt] = useState<number>();

  if (lastAttempt?.status === 'pending' && lastAttempt.submittedAt !== followedAt) {
    setFollowedAt(lastAttempt.submittedAt);
  }

  return lastAttempt?.submittedAt === followedAt ? getSuccess(lastAttempt) : undefined;
};

/** The approvals of one pull request from this tab, also the ones that an earlier page sent. */
export const useAttempts = ({ address, onApproved }: UseAttemptsOptions): Attempts => {
  const attemptList = useMutationState<Attempt>({
    filters: { mutationKey: prepareApproveKey(address), exact: true },
  });
  const lastAttempt = attemptList.at(LAST);
  const success = useFollowedSuccess(lastAttempt);
  const reportSuccess = useEffectEvent(onApproved);

  useEffect(() => {
    if (success !== undefined) {
      reportSuccess(success);
    }
  }, [success]);

  const openAttemptList = getAttemptListSinceSuccess(attemptList);
  const lastOpenAttempt = openAttemptList.at(LAST);

  return {
    // After the success too, so that nothing can be pressed until the queue is open.
    runningSha:
      lastAttempt?.status === 'pending' || success !== undefined
        ? lastAttempt?.variables
        : undefined,
    movedRefusal: openAttemptList
      .map(getMovedRefusal)
      .filter((refusal) => refusal !== undefined)
      .at(LAST),
    movedLabelState: getMovedRefusal(lastOpenAttempt) && getRefusal(lastOpenAttempt)?.labelState,
    failure: getFailure(lastOpenAttempt),
  };
};
