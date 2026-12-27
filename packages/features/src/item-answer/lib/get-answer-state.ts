import type { CommentProblem } from '@docket/config/src/decision/comment-text';
import { getCommentProblem } from '@docket/config/src/decision/comment-text';
import type { WaitingReasonCode } from '@docket/config/src/queue/waiting-reason-code';
import { WAITING_REASON_CODE } from '@docket/config/src/queue/waiting-reason-code';
import type { ObjectValuesUnion } from '@docket/core/src/primitives/utility-types/object-values-union';

/** What sending does. */
export const ANSWER_MODE = {
  /** It also lets the agent continue. */
  Resume: 'RESUME',
  Answer: 'ANSWER',
  /** On a pull request. */
  Comment: 'COMMENT',
} as const;

export type AnswerMode = ObjectValuesUnion<typeof ANSWER_MODE>;

export const SEND_BUTTON = {
  Running: 'RUNNING',
  WaitsForGitHub: 'WAITS_FOR_GITHUB',
  /** There is no text, or not one that can be sent. */
  WaitsForText: 'WAITS_FOR_TEXT',
  Ready: 'READY',
} as const;

export type SendButton = ObjectValuesUnion<typeof SEND_BUTTON>;

export interface OpenItem {
  isPullRequest: boolean;
  reasonCode: WaitingReasonCode | null;
  /** Its repository cannot be read now. */
  hasFailure: boolean;
}

interface AnswerStateOptions {
  /** Undefined for every item that is not open. */
  item: OpenItem | undefined;
  text: string;
  isRunning: boolean;
}

export interface AnswerState {
  mode: AnswerMode;
  button: SendButton;
  textProblem: CommentProblem | undefined;
}

const NO_TEXT = '';

const getMode = ({ item, text, isRunning }: AnswerStateOptions): AnswerMode | undefined => {
  if (item === undefined) {
    return undefined;
  }

  if (item.isPullRequest) {
    return ANSWER_MODE.Comment;
  }

  if (item.reasonCode === WAITING_REASON_CODE.AgentStopped) {
    return ANSWER_MODE.Resume;
  }

  // A refresh may take the reason away, but not the text.
  return item.reasonCode !== null || text !== NO_TEXT || isRunning ? ANSWER_MODE.Answer : undefined;
};

/** Undefined when there is nothing to answer. */
export const getAnswerState = (options: AnswerStateOptions): AnswerState | undefined => {
  const mode = getMode(options);

  if (mode === undefined) {
    return undefined;
  }

  const textProblem = getCommentProblem(options.text);

  if (options.isRunning) {
    return { mode, button: SEND_BUTTON.Running, textProblem };
  }

  if (options.item?.hasFailure === true) {
    return { mode, button: SEND_BUTTON.WaitsForGitHub, textProblem };
  }

  return {
    mode,
    button: textProblem === undefined ? SEND_BUTTON.Ready : SEND_BUTTON.WaitsForText,
    textProblem,
  };
};
