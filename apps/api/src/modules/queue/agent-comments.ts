import type { PullRequestComment } from './queue-input.types';

import { parseMarker, removeMarker } from './afk-marker';
import { getFirstSentence } from './first-sentence';
import { compareCommentOrder, getOwnerCommentList, getTrustedCommentList } from './human-comments';

interface GetOpenDeviationIdListOptions {
  storyCommentList: readonly PullRequestComment[];
  pullRequestCommentList: readonly PullRequestComment[];
  humanLoginList: readonly string[];
}

const DEVIATION_KIND = 'deviation';
const REPORT_KIND = 'report';
const LAST_INDEX = -1;

export const getOpenDeviationIdList = ({
  storyCommentList,
  pullRequestCommentList,
  humanLoginList,
}: GetOpenDeviationIdListOptions): string[] => {
  const lastAnswer = getOwnerCommentList(
    [...storyCommentList, ...pullRequestCommentList],
    humanLoginList,
  ).at(LAST_INDEX);
  const idList = getTrustedCommentList(storyCommentList, humanLoginList)
    .filter((comment) => lastAnswer === undefined || compareCommentOrder(comment, lastAnswer) > 0)
    .map(({ body }) => parseMarker(body))
    .flatMap((marker) =>
      marker?.['kind'] === DEVIATION_KIND && marker['item'] !== undefined ? [marker['item']] : [],
    );

  return [...new Set(idList)];
};

const checkIsReport = ({ body }: PullRequestComment): boolean => {
  const marker = parseMarker(body);
  const isReleasedClaim = marker?.['at'] !== undefined;

  return marker?.['kind'] === REPORT_KIND && !isReleasedClaim;
};

export const getReportSentence = (
  commentList: readonly PullRequestComment[],
  humanLoginList: readonly string[],
): string | null => {
  const report = getTrustedCommentList(commentList, humanLoginList).findLast(checkIsReport);

  return report === undefined ? null : getFirstSentence(removeMarker(report.body));
};
