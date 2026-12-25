import type { OpenIssue, PullRequestComment } from './queue-input.types';

import { checkIsMarked, parseMarker, removeMarker } from './afk-marker';
import { getFirstSentence } from './first-sentence';
import { compareCommentOrder, getOwnerCommentList, getTrustedCommentList } from './human-comments';
import { getRequirementHash, getRequirementList } from './requirement-list';

/** The issue or the pull request that the comments are on. */
export type CommentSource = Pick<OpenIssue, 'commentList' | 'url'>;

interface GetOpenDeviationListOptions {
  storyCommentList: readonly PullRequestComment[];
  pullRequestCommentList: readonly PullRequestComment[];
  humanLoginList: readonly string[];
}

interface PrepareDeviationListOptions extends GetOpenDeviationListOptions {
  /** The text of the story. */
  body: string | null;
}

interface OpenDeviation {
  id: string;
  /** Of the requirement that it was written for. */
  requirementHash: string | undefined;
  reason: string;
}

interface Deviation {
  id: string;
  /** Null when the requirement it was written for is not in the story now. */
  text: string | null;
  reason: string;
}

interface SourcedComment extends PullRequestComment {
  sourceUrl: string;
}

export interface AgentComment {
  text: string;
  createdAt: string;
  url: string;
}

interface GetLastCommentUntilOptions {
  source: CommentSource;
  humanLoginList: readonly string[];
  until: string;
}

const DEVIATION_KIND = 'deviation';
const REPORT_KIND = 'report';
const LAST_INDEX = -1;

const parseDeviation = ({ body }: PullRequestComment): OpenDeviation | undefined => {
  const marker = parseMarker(body);
  const id = marker?.['item'];

  return marker?.['kind'] === DEVIATION_KIND && id !== undefined
    ? { id, requirementHash: marker['of'], reason: removeMarker(body) }
    : undefined;
};

/** The latest one of each id, at the place of the first one. */
const getOpenDeviationList = ({
  storyCommentList,
  pullRequestCommentList,
  humanLoginList,
}: GetOpenDeviationListOptions): OpenDeviation[] => {
  const lastAnswer = getOwnerCommentList(
    [...storyCommentList, ...pullRequestCommentList],
    humanLoginList,
  ).at(LAST_INDEX);
  const deviationList = getTrustedCommentList(storyCommentList, humanLoginList)
    .filter((comment) => lastAnswer === undefined || compareCommentOrder(comment, lastAnswer) > 0)
    .flatMap((comment) => parseDeviation(comment) ?? []);

  return [...new Map(deviationList.map((deviation) => [deviation.id, deviation])).values()];
};

export const getOpenDeviationIdList = (options: GetOpenDeviationListOptions): string[] =>
  getOpenDeviationList(options).map(({ id }) => id);

/** An id is only a place in the list, so the text is found by the hash of the requirement. */
export const prepareDeviationList = ({
  body,
  ...options
}: PrepareDeviationListOptions): Deviation[] => {
  const textByHash = new Map(
    getRequirementList(body).map(({ text }) => [getRequirementHash(text), text]),
  );

  return getOpenDeviationList(options).map(({ id, requirementHash, reason }) => ({
    id,
    text: textByHash.get(requirementHash ?? '') ?? null,
    reason,
  }));
};

const checkIsReport = ({ body }: PullRequestComment): boolean => {
  const marker = parseMarker(body);
  const isReleasedClaim = marker?.['at'] !== undefined;

  return marker?.['kind'] === REPORT_KIND && !isReleasedClaim;
};

const getSourcedCommentList = (sourceList: readonly CommentSource[]): SourcedComment[] =>
  sourceList.flatMap(({ url, commentList }) =>
    commentList.map((comment) => ({ ...comment, sourceUrl: url })),
  );

const prepareAgentComment = ({ id, body, createdAt, sourceUrl }: SourcedComment): AgentComment => ({
  text: removeMarker(body),
  createdAt,
  url: `${sourceUrl}#issuecomment-${id}`,
});

export const getReportSourceList = (
  item: CommentSource,
  story: CommentSource | undefined,
): CommentSource[] => (story === undefined ? [item] : [story, item]);

export const getLastReport = (
  sourceList: readonly CommentSource[],
  humanLoginList: readonly string[],
): AgentComment | null => {
  const report = getTrustedCommentList(getSourcedCommentList(sourceList), humanLoginList).findLast(
    (comment) => checkIsReport(comment),
  );

  return report === undefined ? null : prepareAgentComment(report);
};

export const getReportSentence = (
  sourceList: readonly CommentSource[],
  humanLoginList: readonly string[],
): string | null => {
  const report = getLastReport(sourceList, humanLoginList);

  return report === null ? null : getFirstSentence(report.text);
};

/** GitHub has whole seconds, so a comment of the same second still counts. */
export const getLastCommentUntil = ({
  source,
  humanLoginList,
  until,
}: GetLastCommentUntilOptions): AgentComment | null => {
  const comment = getTrustedCommentList(getSourcedCommentList([source]), humanLoginList).findLast(
    ({ body, createdAt }) => checkIsMarked(body) && Date.parse(createdAt) <= Date.parse(until),
  );

  return comment === undefined ? null : prepareAgentComment(comment);
};
