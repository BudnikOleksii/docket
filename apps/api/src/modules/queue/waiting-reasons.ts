import { WAITING_REASON_CODE } from '@docket/config/src/queue/waiting-reason-code';

import type { WaitingReasonDto } from '../../shared/dtos/waiting-reason.dto';
import type { CommentSource } from './agent-comments';
import type {
  OpenIssue,
  OpenPullRequest,
  PullRequestComment,
  RepositoryItems,
} from './queue-input.types';

import { REVIEW_VERDICT } from './afk-review';
import { getOpenDeviationIdList, getReportSentence, getReportSourceList } from './agent-comments';
import { checkIsHuman, getOwnerCommentList } from './human-comments';
import { checkHasLabel, getLastLabelEvent } from './label-state';
import { getLatestReview } from './latest-review';
import { getRiskySummary } from './risky-files';

export interface WaitingState {
  waitingSince: string;
  reason: WaitingReasonDto;
}

type RepositoryRules = Pick<
  RepositoryItems,
  'humanLoginList' | 'labelNames' | 'riskyPathList' | 'branchPrefix'
>;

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

const checkIsApproved = (
  pullRequest: OpenPullRequest,
  { humanLoginList, labelNames: { approved } }: RepositoryRules,
): boolean => {
  const event = getLastLabelEvent(pullRequest, approved);

  return (
    checkHasLabel(pullRequest, approved) &&
    event !== undefined &&
    checkIsHuman(event.actorLogin, humanLoginList) &&
    pullRequest.headPushedAt !== null &&
    Date.parse(event.createdAt) > Date.parse(pullRequest.headPushedAt)
  );
};

const checkCanBeApproved = (
  { isDraft, isFromFork, authorLogin }: OpenPullRequest,
  { humanLoginList }: RepositoryRules,
): boolean => !isDraft && !isFromFork && checkIsHuman(authorLogin, humanLoginList);

const getApprovalState = (
  pullRequest: OpenPullRequest,
  rules: RepositoryRules,
): WaitingState | undefined => {
  const latest = getLatestReview(pullRequest, rules.humanLoginList);
  const riskySummary = getRiskySummary({
    fileList: pullRequest.fileList,
    riskyPathList: rules.riskyPathList,
  });

  return latest?.review.verdict === REVIEW_VERDICT.Pass &&
    riskySummary !== undefined &&
    checkCanBeApproved(pullRequest, rules) &&
    !checkIsApproved(pullRequest, rules)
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

const checkIsAnswered = (
  item: OpenIssue,
  { humanLoginList, labelNames: { needsInput } }: RepositoryRules,
): boolean => {
  const event = getLastLabelEvent(item, needsInput);

  return (
    event !== undefined &&
    getOwnerCommentList(item.commentList, humanLoginList).some(
      ({ createdAt }) => Date.parse(createdAt) > Date.parse(event.createdAt),
    )
  );
};

const getQuestionState = (item: OpenIssue, rules: RepositoryRules): WaitingState | undefined =>
  checkHasLabel(item, rules.labelNames.needsInput) && !checkIsAnswered(item, rules)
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
    getStoppedState({
      item: pullRequest,
      storyCommentList,
      pullRequestCommentList: commentList,
      reportSourceList: getReportSourceList(pullRequest, story),
      rules,
    }) ??
    getQuestionState(pullRequest, rules)
  );
};
