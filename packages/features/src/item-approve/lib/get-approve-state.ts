import type { HeadReviewState } from '@docket/config/src/item/head-review-state';
import { HEAD_REVIEW_STATE } from '@docket/config/src/item/head-review-state';
import type { WaitingReasonCode } from '@docket/config/src/queue/waiting-reason-code';
import { WAITING_REASON_CODE } from '@docket/config/src/queue/waiting-reason-code';

export const APPROVE_BUTTON = {
  None: 'NONE',
  Running: 'RUNNING',
  WaitsForGitHub: 'WAITS_FOR_GITHUB',
  WaitsForReview: 'WAITS_FOR_REVIEW',
  Ready: 'READY',
} as const;

export interface OpenPullRequest {
  headSha: string;
  reasonCode: WaitingReasonCode | null;
  headReviewState: HeadReviewState | null;
  /** Its repository cannot be read now. */
  hasFailure: boolean;
}

export interface Move {
  readSha: string;
  newSha: string;
}

export interface ApproveStateOptions {
  /** Undefined for every other answer. */
  pullRequest: OpenPullRequest | undefined;
  runningSha: string | undefined;
  /** The first head that this page showed with "approval needed". */
  firstSha: string | undefined;
  /** The last attempt that was refused because the head had moved. */
  movedRefusal: Move | undefined;
}

export type ApproveButton =
  | { kind: typeof APPROVE_BUTTON.None | typeof APPROVE_BUTTON.WaitsForGitHub }
  | {
      kind:
        | typeof APPROVE_BUTTON.Ready
        | typeof APPROVE_BUTTON.Running
        | typeof APPROVE_BUTTON.WaitsForReview;
      headSha: string;
    };

export interface ApproveState {
  button: ApproveButton;
  move: Move | undefined;
}

type MoveOptions = Pick<ApproveStateOptions, 'firstSha' | 'movedRefusal'> & {
  headSha: string;
};

const getMove = ({ headSha, firstSha, movedRefusal }: MoveOptions): Move | undefined => {
  const readSha = movedRefusal?.readSha ?? firstSha;

  if (readSha === undefined) {
    return undefined;
  }

  // The API may still answer with the read commit for a while after the refusal.
  const newSha = headSha === readSha ? movedRefusal?.newSha : headSha;

  return newSha === undefined ? undefined : { readSha, newSha };
};

const getOpenButton = (pullRequest: OpenPullRequest, move: Move | undefined): ApproveButton => {
  const { headSha, reasonCode, headReviewState, hasFailure } = pullRequest;
  const isApprovalNeeded = reasonCode === WAITING_REASON_CODE.ApprovalNeeded;
  const isReviewPassed =
    move === undefined || (headSha === move.newSha && headReviewState === HEAD_REVIEW_STATE.Passed);

  if (!isApprovalNeeded && isReviewPassed) {
    return { kind: APPROVE_BUTTON.None };
  }

  if (hasFailure) {
    return { kind: APPROVE_BUTTON.WaitsForGitHub };
  }

  return move === undefined || isReviewPassed
    ? { kind: APPROVE_BUTTON.Ready, headSha }
    : { kind: APPROVE_BUTTON.WaitsForReview, headSha: move.newSha };
};

export const getApproveState = ({
  pullRequest,
  runningSha,
  firstSha,
  movedRefusal,
}: ApproveStateOptions): ApproveState => {
  const move = pullRequest && getMove({ headSha: pullRequest.headSha, firstSha, movedRefusal });

  if (runningSha !== undefined) {
    return { button: { kind: APPROVE_BUTTON.Running, headSha: runningSha }, move };
  }

  return {
    button:
      pullRequest === undefined ? { kind: APPROVE_BUTTON.None } : getOpenButton(pullRequest, move),
    move,
  };
};
