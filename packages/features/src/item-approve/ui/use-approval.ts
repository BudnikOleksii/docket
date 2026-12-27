import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import type { LabelState } from '@docket/config/src/decision/label-state';
import { ITEM_STATE } from '@docket/config/src/item/item-state';
import { WAITING_REASON_CODE } from '@docket/config/src/queue/waiting-reason-code';
import type { ItemResponseDto } from '@docket/core/src/api-contract/types.gen';
import type { BackendApi, ItemAnswer } from '@docket/core/src/ports/backend-api';
import type { NextFocus } from '@docket/entities/src/item/api/leave-queue';
import type { ItemAddress } from '@docket/entities/src/item/api/prepare-item-query';

import type { ApproveState } from '../lib/get-approve-state';
import type { Failure } from './use-attempts';

import { prepareApproveMutation, sendApproval } from '../api/prepare-approve-mutation';
import { getApproveState } from '../lib/get-approve-state';
import { useAttempts } from './use-attempts';

/** What was approved, and where the focus goes in the queue. */
export interface Approval {
  repositoryName: string;
  number: string;
  headSha: string;
  nextFocus: NextFocus;
}

export interface UseApprovalOptions extends ItemAddress {
  backendApi: Pick<BackendApi, 'approveItem'>;
  answer: ItemAnswer | undefined;
  onApproved: (approval: Approval) => void;
}

interface ApprovalState extends ApproveState {
  pullRequest: ItemResponseDto | undefined;
  /** What the refusal of a moved head said about the label. */
  movedLabelState: LabelState | undefined;
  failure: Failure | undefined;
  approve: (headSha: string) => void;
}

const getOpenPullRequest = (answer: ItemAnswer | undefined): ItemResponseDto | undefined =>
  answer !== undefined && 'state' in answer && answer.state === ITEM_STATE.Open
    ? answer
    : undefined;

const checkIsApprovalNeeded = (pullRequest: ItemResponseDto | undefined): boolean =>
  pullRequest?.reason?.code === WAITING_REASON_CODE.ApprovalNeeded;

/** Only the SHA is kept, never the answer. */
const useFirstSha = (pullRequest: ItemResponseDto | undefined): string | undefined => {
  const [firstSha, setFirstSha] = useState<string>();

  if (firstSha === undefined && checkIsApprovalNeeded(pullRequest)) {
    setFirstSha(pullRequest?.headSha);
  }

  return firstSha;
};

export const useApproval = ({
  backendApi,
  answer,
  onApproved,
  ...address
}: UseApprovalOptions): ApprovalState => {
  const queryClient = useQueryClient();
  const { mutateAsync } = useMutation(
    prepareApproveMutation({ backendApi, queryClient, ...address }),
  );
  const pullRequest = getOpenPullRequest(answer);
  const firstSha = useFirstSha(pullRequest);
  const { runningSha, movedRefusal, movedLabelState, failure } = useAttempts({
    address,
    onApproved: (result) => {
      onApproved({
        repositoryName: answer?.repository?.name ?? address.repo,
        number: address.number,
        headSha: result.headSha,
        nextFocus: result.nextFocus,
      });
    },
  });
  const isFailureShown =
    checkIsApprovalNeeded(pullRequest) && failure?.headSha === pullRequest?.headSha;

  const approve = (headSha: string): void => {
    void sendApproval({
      queryClient,
      address,
      // The failure is read from the cache, like everything about an attempt.
      send: async () => mutateAsync(headSha).catch(() => undefined),
    });
  };

  return {
    ...getApproveState({
      pullRequest: pullRequest && {
        headSha: pullRequest.headSha,
        reasonCode: pullRequest.reason?.code ?? null,
        headReviewState: pullRequest.headReview?.state ?? null,
        hasFailure: pullRequest.repository.failure !== null,
      },
      runningSha,
      firstSha,
      movedRefusal,
    }),
    pullRequest,
    movedLabelState,
    failure: isFailureShown ? failure : undefined,
    approve,
  };
};
