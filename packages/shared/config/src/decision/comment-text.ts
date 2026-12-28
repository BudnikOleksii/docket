import type { ObjectValuesUnion } from '@docket/core/src/primitives/utility-types/object-values-union';

/** The scripts of afk count a comment that begins with it as one of an agent. */
export const MARKER_START = '<!-- afk:';

/** The limit of GitHub, counted in UTF-16 code units, which are never fewer than its characters. */
export const MAX_COMMENT_LENGTH = 65_536;

export const COMMENT_PROBLEM = {
  Empty: 'EMPTY',
  Marked: 'MARKED',
  TooLong: 'TOO_LONG',
} as const;

export type CommentProblem = ObjectValuesUnion<typeof COMMENT_PROBLEM>;

// `trim` would let invisible characters such as U+200B through.
const EMPTY_PATTERN = /^[\p{White_Space}\p{Cc}\p{Cf}]*$/u;

export const checkIsEmptyText = (text: string): boolean => EMPTY_PATTERN.test(text);

/** Why a text cannot be sent as a comment of the owner; nothing when it can. */
export const getCommentProblem = (text: string): CommentProblem | undefined => {
  if (checkIsEmptyText(text)) {
    return COMMENT_PROBLEM.Empty;
  }

  // Nobody knows whether GitHub keeps the spaces before it.
  if (text.trimStart().startsWith(MARKER_START)) {
    return COMMENT_PROBLEM.Marked;
  }

  return text.length > MAX_COMMENT_LENGTH ? COMMENT_PROBLEM.TooLong : undefined;
};
