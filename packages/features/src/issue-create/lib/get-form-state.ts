import type { CommentProblem } from '@docket/config/src/decision/comment-text';
import { getCommentProblem } from '@docket/config/src/decision/comment-text';
import type { IssueTitleProblem } from '@docket/config/src/decision/issue-title';
import { getIssueTitleProblem } from '@docket/config/src/decision/issue-title';
import type { ObjectValuesUnion } from '@docket/core/src/primitives/utility-types/object-values-union';

export const CREATE_BUTTON = {
  Running: 'RUNNING',
  WaitsForGitHub: 'WAITS_FOR_GITHUB',
  /** The title or the text is missing, or is not one that can be sent. */
  WaitsForText: 'WAITS_FOR_TEXT',
  Ready: 'READY',
} as const;

export type CreateButton = ObjectValuesUnion<typeof CREATE_BUTTON>;

interface FormStateOptions {
  title: string;
  body: string;
  isRunning: boolean;
  /** The repository cannot be read now. */
  hasFailure: boolean;
}

export interface FormState {
  button: CreateButton;
  titleProblem: IssueTitleProblem | undefined;
  textProblem: CommentProblem | undefined;
}

export const getFormState = ({
  title,
  body,
  isRunning,
  hasFailure,
}: FormStateOptions): FormState => {
  const titleProblem = getIssueTitleProblem(title);
  const textProblem = getCommentProblem(body);

  if (isRunning) {
    return { button: CREATE_BUTTON.Running, titleProblem, textProblem };
  }

  if (hasFailure) {
    return { button: CREATE_BUTTON.WaitsForGitHub, titleProblem, textProblem };
  }

  const canBeSent = titleProblem === undefined && textProblem === undefined;

  return {
    button: canBeSent ? CREATE_BUTTON.Ready : CREATE_BUTTON.WaitsForText,
    titleProblem,
    textProblem,
  };
};
