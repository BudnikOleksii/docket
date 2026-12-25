import type { PullRequestComment } from './queue-input.types';

import { checkIsMarked } from './afk-marker';

export const compareCommentOrder = (left: PullRequestComment, right: PullRequestComment): number =>
  Date.parse(left.createdAt) - Date.parse(right.createdAt) || left.id - right.id;

export const checkIsHuman = (login: string | null, humanLoginList: readonly string[]): boolean =>
  humanLoginList.some((human) => human.toLowerCase() === login?.toLowerCase());

/** The owner and the agents write with the same logins, so both are in it, the oldest first. */
export const getTrustedCommentList = (
  commentList: readonly PullRequestComment[],
  humanLoginList: readonly string[],
): PullRequestComment[] =>
  commentList
    .filter(({ authorLogin }) => checkIsHuman(authorLogin, humanLoginList))
    .toSorted(compareCommentOrder);

export const getOwnerCommentList = (
  commentList: readonly PullRequestComment[],
  humanLoginList: readonly string[],
): PullRequestComment[] =>
  getTrustedCommentList(commentList, humanLoginList).filter(({ body }) => !checkIsMarked(body));
