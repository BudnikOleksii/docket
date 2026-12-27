import { WAITING_REASON_CODE } from '@docket/config/src/queue/waiting-reason-code';

import type { WaitingReasonDto } from '../../shared/dtos/waiting-reason.dto';
import type { CommentSource } from './agent-comments';
import type { RepositoryRules } from './approval-case';
import type { OpenIssue, OpenPullRequest, PullRequestComment } from './queue-input.types';

import { APPROVAL_CASE } from '../../shared/approval-case';
import { getOpenDeviationIdList, getReportSentence, getReportSourceList } from './agent-comments';
import { checkIsApprovedAfterStop, getApprovalCase } from './approval-case';
import { getOwnerCommentList } from './human-comments';
import { checkHasLabel, getLastLabelEvent } from './label-state';
import { getLatestReview } from './latest-review';
import { getRiskySummary } from './risky-files';

export interface WaitingState {
  waitingSince: string;
  reason: WaitingReasonDto;
}

interface GetStoppedStateOptions {
  item: OpenIssue;
  storyCommentList: readonly PullRequestComment[];
  pullRequestCommentList: readonly PullRequestComment[];
  reportSourceList: readonly CommentSource[];
  rules: RepositoryRules;
}

interface GetIssueStateOptions {
  issue: OpenIssue;
  pullRequestList: readonly OpenPullRequest[];
  rules: RepositoryRules;
}

interface GetPullRequestStateOptions {
  pullRequest: OpenPullRequest;
  story: OpenIssue | undefined;
  rules: RepositoryRules;
}

const BEHAVIOUR_ID_PREFIX = 'B';

const getApprovalState = (
  pullRequest: OpenPullRequest,
  rules: RepositoryRules,
): WaitingState | undefined => {
  const latest = getLatestReview(pullRequest, rules.humanLoginList);
  const riskySummary = getRiskySummary({
    fileList: pullRequest.fileList,
    riskyPathList: rules.riskyPathList,
  });

  return getApprovalCase(pullRequest, rules) === APPROVAL_CASE.Needed &&
    latest !== undefined &&
    riskySummary !== undefined
    ? {
        waitingSince: latest.createdAt,
        reason: { code: WAITING_REASON_CODE.ApprovalNeeded, ...riskySummary },
      }
    : undefined;
};

const getDeviationState = (
  pullRequest: OpenPullRequest,
  { humanLoginList }: RepositoryRules,
): WaitingState | undefined => {
  const latest = getLatestReview(pullRequest, humanLoginList);

  return latest?.review.isWaitingForHuman === true
    ? {
        waitingSince: latest.createdAt,
        reason: {
          code: WAITING_REASON_CODE.DeviationToAccept,
          itemIdList: latest.review.deviatedItemIdList.filter((id) =>
            id.startsWith(BEHAVIOUR_ID_PREFIX),
          ),
        },
      }
    : undefined;
};

const getLabelledSince = (item: OpenIssue, labelName: string): string =>
  getLastLabelEvent(item, labelName)?.createdAt ?? item.createdAt;

const getStoppedState = ({
  item,
  storyCommentList,
  pullRequestCommentList,
  reportSourceList,
  rules: { humanLoginList, labelNames },
}: GetStoppedStateOptions): WaitingState | undefined =>
  checkHasLabel(item, labelNames.needsHuman)
    ? {
        waitingSince: getLabelledSince(item, labelNames.needsHuman),
        reason: {
          code: WAITING_REASON_CODE.AgentStopped,
          itemIdList: getOpenDeviationIdList({
            storyCommentList,
            pullRequestCommentList,
            humanLoginList,
          }),
          reportSentence: getReportSentence(reportSourceList, humanLoginList),
        },
      }
    : undefined;

/** The owner wrote after the label was set the last time. */
export const checkIsAnsweredSince = (
  item: OpenIssue,
  humanLoginList: readonly string[],
  labelName: string,
): boolean => {
  const event = getLastLabelEvent(item, labelName);

  return (
    event !== undefined &&
    getOwnerCommentList(item.commentList, humanLoginList).some(
      ({ createdAt }) => Date.parse(createdAt) > Date.parse(event.createdAt),
    )
  );
};

const getQuestionState = (item: OpenIssue, rules: RepositoryRules): WaitingState | undefined =>
  checkHasLabel(item, rules.labelNames.needsInput) &&
  !checkIsAnsweredSince(item, rules.humanLoginList, rules.labelNames.needsInput)
    ? {
        waitingSince: getLabelledSince(item, rules.labelNames.needsInput),
        reason: { code: WAITING_REASON_CODE.QuestionToAnswer },
      }
    : undefined;

export const getIssueState = ({
  issue,
  pullRequestList,
  rules,
}: GetIssueStateOptions): WaitingState | undefined =>
  getStoppedState({
    item: issue,
    storyCommentList: issue.commentList,
    pullRequestCommentList: pullRequestList.flatMap(({ commentList }) => commentList),
    reportSourceList: [issue],
    rules,
  }) ?? getQuestionState(issue, rules);

export const getPullRequestState = ({
  pullRequest,
  story,
  rules,
}: GetPullRequestStateOptions): WaitingState | undefined => {
  const { commentList } = pullRequest;
  const storyCommentList = story?.commentList ?? [];

  return (
    getApprovalState(pullRequest, rules) ??
    getDeviationState(pullRequest, rules) ??
    (checkIsApprovedAfterStop(pullRequest, rules)
      ? undefined
      : getStoppedState({
          item: pullRequest,
          storyCommentList,
          pullRequestCommentList: commentList,
          reportSourceList: getReportSourceList(pullRequest, story),
          rules,
        })) ??
    getQuestionState(pullRequest, rules)
  );
};
