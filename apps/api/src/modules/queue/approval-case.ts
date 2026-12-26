import type { ApprovalCase } from '../../shared/approval-case';
import type { LabelEvent, OpenPullRequest, RepositoryItems } from './queue-input.types';

import { APPROVAL_CASE } from '../../shared/approval-case';
import { REVIEW_VERDICT } from './afk-review';
import { checkIsHuman } from './human-comments';
import { checkHasLabel, getLastLabelEvent } from './label-state';
import { getLatestReview } from './latest-review';
import { getRiskyFileList } from './risky-files';

export type RepositoryRules = Pick<
  RepositoryItems,
  'humanLoginList' | 'labelNames' | 'riskyPathList' | 'branchPrefix'
>;

/** The event of a label that afk counts for the head; nothing when there is no such label. */
const getValidApproval = (
  pullRequest: OpenPullRequest,
  { humanLoginList, labelNames: { approved } }: RepositoryRules,
): LabelEvent | undefined => {
  const event = getLastLabelEvent(pullRequest, approved);

  return checkHasLabel(pullRequest, approved) &&
    event !== undefined &&
    checkIsHuman(event.actorLogin, humanLoginList) &&
    pullRequest.headPushedAt !== null &&
    Date.parse(event.createdAt) > Date.parse(pullRequest.headPushedAt)
    ? event
    : undefined;
};

/** The guard `human-approved` of `scripts/afk/labels.mjs`: afk then removes `needs human` itself. */
export const checkIsApprovedAfterStop = (
  pullRequest: OpenPullRequest,
  rules: RepositoryRules,
): boolean => {
  const approval = getValidApproval(pullRequest, rules);
  const stop = getLastLabelEvent(pullRequest, rules.labelNames.needsHuman);

  return (
    approval !== undefined &&
    stop !== undefined &&
    Date.parse(approval.createdAt) > Date.parse(stop.createdAt)
  );
};

const checkCanBeApproved = (
  { isDraft, isFromFork, authorLogin, fileList }: OpenPullRequest,
  { humanLoginList, riskyPathList }: RepositoryRules,
): boolean =>
  !isDraft &&
  !isFromFork &&
  checkIsHuman(authorLogin, humanLoginList) &&
  getRiskyFileList({ fileList, riskyPathList }).length > 0;

export const getApprovalCase = (
  pullRequest: OpenPullRequest,
  rules: RepositoryRules,
): ApprovalCase => {
  if (!checkCanBeApproved(pullRequest, rules)) {
    return APPROVAL_CASE.Nothing;
  }

  const latest = getLatestReview(pullRequest, rules.humanLoginList);

  if (latest?.review.verdict !== REVIEW_VERDICT.Pass) {
    return APPROVAL_CASE.NotReviewed;
  }

  return getValidApproval(pullRequest, rules) === undefined
    ? APPROVAL_CASE.Needed
    : APPROVAL_CASE.Approved;
};
