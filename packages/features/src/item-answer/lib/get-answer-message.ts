import type { CommentRefusalCode } from '@docket/config/src/decision/comment-refusal-code';
import { COMMENT_REFUSAL_CODE } from '@docket/config/src/decision/comment-refusal-code';
import type { CommentState } from '@docket/config/src/decision/comment-state';
import { COMMENT_STATE } from '@docket/config/src/decision/comment-state';
import type { LabelState } from '@docket/config/src/decision/label-state';
import { LABEL_STATE } from '@docket/config/src/decision/label-state';
import type { RepositoryFailureCode } from '@docket/config/src/repository/repository-failure-code';
import type { ApiProblem } from '@docket/core/src/primitives/api-problem/api-problem';

export const ANSWER_MESSAGE = {
  NotPosted: 'NOT_POSTED',
  /** Nobody knows whether the comment is posted. */
  NotKnown: 'NOT_KNOWN',
  /** The comment is posted, and only the label is left to remove. */
  LabelStays: 'LABEL_STAYS',
  LabelNotKnown: 'LABEL_NOT_KNOWN',
  /** The comment is posted, and removing the label would be wrong. */
  StoppedAgain: 'STOPPED_AGAIN',
  NotCounted: 'NOT_COUNTED',
} as const;

export interface Refusal {
  code: CommentRefusalCode;
  commentState: CommentState;
  labelState: LabelState;
  gitHubFailureCode: RepositoryFailureCode | null;
}

/** An attempt without a success, the running one included. */
export interface Attempt {
  /** Null when it was only about the label. */
  body: string | null;
  isResuming: boolean;
  isRunning: boolean;
  /** Undefined also when the answer of the API could not be read. */
  refusal: Refusal | undefined;
  /** Why there is neither a success nor a refusal. */
  problem: ApiProblem;
}

export interface AnswerMessage {
  kind: (typeof ANSWER_MESSAGE)[keyof typeof ANSWER_MESSAGE];
  refusal: Refusal | undefined;
  /** Why there is no refusal. */
  problem: ApiProblem;
  /** It was about an issue that the agent had stopped on. */
  isResuming: boolean;
}

const LAST = -1;

const getPostedKind = (refusal: Refusal | undefined): AnswerMessage['kind'] => {
  if (refusal?.code === COMMENT_REFUSAL_CODE.NotAnswered) {
    return ANSWER_MESSAGE.StoppedAgain;
  }

  if (refusal?.code === COMMENT_REFUSAL_CODE.CommentNotValid) {
    return ANSWER_MESSAGE.NotCounted;
  }

  return refusal?.labelState === LABEL_STATE.Set
    ? ANSWER_MESSAGE.LabelStays
    : ANSWER_MESSAGE.LabelNotKnown;
};

const getKind = ({ body, refusal }: Attempt): AnswerMessage['kind'] => {
  // Without a text it was only about the label of a comment that an earlier attempt had posted.
  if (body === null || refusal?.commentState === COMMENT_STATE.Posted) {
    return getPostedKind(refusal);
  }

  return refusal?.commentState === COMMENT_STATE.NotPosted
    ? ANSWER_MESSAGE.NotPosted
    : ANSWER_MESSAGE.NotKnown;
};

export const checkIsPosted = ({ kind }: AnswerMessage): boolean =>
  kind !== ANSWER_MESSAGE.NotPosted && kind !== ANSWER_MESSAGE.NotKnown;

/** What the page says about the attempts since the last success. */
export const getAnswerMessage = (attemptList: Attempt[]): AnswerMessage | undefined => {
  const lastEnded = attemptList.filter(({ isRunning }) => !isRunning).at(LAST);

  if (lastEnded === undefined) {
    return undefined;
  }

  const { refusal, problem, isResuming } = lastEnded;
  const message = { kind: getKind(lastEnded), refusal, problem, isResuming };
  const isRunning = attemptList.some((attempt) => attempt.isRunning);

  // What is posted stays posted, whatever the next attempt does.
  return isRunning && !checkIsPosted(message) ? undefined : message;
};
