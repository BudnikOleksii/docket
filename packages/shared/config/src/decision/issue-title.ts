import type { ObjectValuesUnion } from '@docket/core/src/primitives/utility-types/object-values-union';

import { checkIsEmptyText } from './comment-text';

/** The limit of GitHub, counted like the length of a comment. */
export const MAX_ISSUE_TITLE_LENGTH = 256;

export const ISSUE_TITLE_PROBLEM = {
  Empty: 'EMPTY',
  TooLong: 'TOO_LONG',
} as const;

export type IssueTitleProblem = ObjectValuesUnion<typeof ISSUE_TITLE_PROBLEM>;

/** Why a title cannot be sent; nothing when it can. The text of an issue has the rule of a comment. */
export const getIssueTitleProblem = (title: string): IssueTitleProblem | undefined => {
  if (checkIsEmptyText(title)) {
    return ISSUE_TITLE_PROBLEM.Empty;
  }

  return title.length > MAX_ISSUE_TITLE_LENGTH ? ISSUE_TITLE_PROBLEM.TooLong : undefined;
};
