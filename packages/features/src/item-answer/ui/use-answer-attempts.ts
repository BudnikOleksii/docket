import type { MutationState } from '@tanstack/react-query';

import { useMutationState } from '@tanstack/react-query';
import { useEffect, useEffectEvent, useState } from 'react';

import { getApiProblem } from '@docket/core/src/primitives/api-problem/api-problem';
import type { ItemAddress } from '@docket/entities/src/item/api/prepare-item-query';

import type { AnswerRequest, AnswerResult } from '../api/prepare-answer-mutation';
import type { AnswerMessage, Attempt } from '../lib/get-answer-message';

import { prepareAnswerKey } from '../api/prepare-answer-mutation';
import { getAnswerMessage } from '../lib/get-answer-message';

type StoredAttempt = MutationState<AnswerResult, Error, AnswerRequest>;

type Success = Extract<AnswerResult, { isDone: true }>;

interface UseAnswerAttemptsOptions {
  address: ItemAddress;
  onAnswered: (result: Success) => void;
}

interface AnswerAttempts {
  isRunning: boolean;
  message: AnswerMessage | undefined;
}

const LAST = -1;
const NEXT = 1;

const getSuccess = (attempt: StoredAttempt | undefined): Success | undefined =>
  attempt?.data?.isDone === true ? attempt.data : undefined;

const convertAttempt = ({ status, variables, data, error }: StoredAttempt): Attempt => ({
  body: variables?.body ?? null,
  isResuming: variables?.resume === true,
  isRunning: status === 'pending',
  refusal: data?.isDone === false ? data.refusal : undefined,
  problem: getApiProblem(error),
});

const getAttemptListSinceSuccess = (attemptList: StoredAttempt[]): StoredAttempt[] =>
  attemptList.slice(
    attemptList.map((attempt) => getSuccess(attempt) !== undefined).lastIndexOf(true) + NEXT,
  );

/** The success of the attempt that was running while this page was open. An older one opens nothing. */
const useFollowedSuccess = (lastAttempt: StoredAttempt | undefined): Success | undefined => {
  const [followedAt, setFollowedAt] = useState<number>();

  if (lastAttempt?.status === 'pending' && lastAttempt.submittedAt !== followedAt) {
    setFollowedAt(lastAttempt.submittedAt);
  }

  return lastAttempt?.submittedAt === followedAt ? getSuccess(lastAttempt) : undefined;
};

/** The answers to one item from this tab, also the ones that an earlier page sent. */
export const useAnswerAttempts = ({
  address,
  onAnswered,
}: UseAnswerAttemptsOptions): AnswerAttempts => {
  const attemptList = useMutationState<StoredAttempt>({
    filters: { mutationKey: prepareAnswerKey(address), exact: true },
  });
  const lastAttempt = attemptList.at(LAST);
  const success = useFollowedSuccess(lastAttempt);
  const reportSuccess = useEffectEvent(onAnswered);

  useEffect(() => {
    if (success !== undefined) {
      reportSuccess(success);
    }
  }, [success]);

  return {
    // After the success too, so that nothing can be pressed until the queue is open.
    isRunning: lastAttempt?.status === 'pending' || success !== undefined,
    message: getAnswerMessage(getAttemptListSinceSuccess(attemptList).map(convertAttempt)),
  };
};
