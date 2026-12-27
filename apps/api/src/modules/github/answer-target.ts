import type { LabelTarget } from './label-target';

export interface AnswerTarget extends Omit<LabelTarget, 'labelName'> {
  /** The exact text of the comment; null when only the label goes. */
  body: string | null;
  /** The label that stops the agent; null when it has to stay. */
  labelName: string | null;
}

export const getCommentListPath = ({
  owner,
  name,
  number,
}: Omit<LabelTarget, 'labelName'>): string => `/repos/${owner}/${name}/issues/${number}/comments`;
