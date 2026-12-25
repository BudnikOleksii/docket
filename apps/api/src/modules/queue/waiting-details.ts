import { WAITING_REASON_CODE } from '@docket/config/src/queue/waiting-reason-code';

import type { WaitingReasonDto } from '../../shared/dtos/waiting-reason.dto';
import type { AgentComment } from './agent-comments';
import type { OpenIssue, OpenPullRequest, RepositoryItems } from './queue-input.types';
import type { WaitingState } from './waiting-reasons';

import {
  getLastCommentUntil,
  getLastReport,
  getReportSourceList,
  prepareDeviationList,
} from './agent-comments';
import { findStory, getPullRequestListOf } from './story-link';
import { getIssueState, getPullRequestState } from './waiting-reasons';

interface GetAgentCommentOptions {
  state: WaitingState | undefined;
  item: OpenIssue;
  story?: OpenIssue | undefined;
  humanLoginList: readonly string[];
}

interface PullRequestDetails {
  reason: WaitingReasonDto | null;
  agentComment: AgentComment | null;
}

interface IssueDetails extends PullRequestDetails {
  waitingSince: string | null;
  pullRequest: Pick<OpenPullRequest, 'number' | 'title'> | null;
  deviationList: ReturnType<typeof prepareDeviationList>;
}

/** A report may be on the item or on its story, and the newer one counts; a question is looked for on the item first. */
const getAgentComment = ({
  state,
  item,
  story,
  humanLoginList,
}: GetAgentCommentOptions): AgentComment | null => {
  if (state?.reason.code === WAITING_REASON_CODE.AgentStopped) {
    return getLastReport(getReportSourceList(item, story), humanLoginList);
  }

  if (state?.reason.code !== WAITING_REASON_CODE.QuestionToAnswer) {
    return null;
  }

  const options = { humanLoginList, until: state.waitingSince };

  return (
    getLastCommentUntil({ ...options, source: item }) ??
    (story === undefined ? null : getLastCommentUntil({ ...options, source: story }))
  );
};

/** Also when the queue shows the story instead of the pull request. */
export const getPullRequestDetails = (
  pullRequest: OpenPullRequest,
  repository: RepositoryItems,
): PullRequestDetails => {
  const story = findStory(pullRequest, repository);
  const state = getPullRequestState({ pullRequest, story, rules: repository });
  const { humanLoginList } = repository;

  return {
    reason: state?.reason ?? null,
    agentComment: getAgentComment({ state, item: pullRequest, story, humanLoginList }),
  };
};

/** Also when the queue shows the pull request instead of the issue. */
export const getIssueDetails = (issue: OpenIssue, repository: RepositoryItems): IssueDetails => {
  const { humanLoginList } = repository;
  const pullRequestList = getPullRequestListOf(issue, repository);
  const [newestPullRequest] = pullRequestList.toSorted((left, right) => right.number - left.number);
  const state = getIssueState({ issue, pullRequestList, rules: repository });

  return {
    reason: state?.reason ?? null,
    waitingSince: state?.waitingSince ?? null,
    pullRequest:
      newestPullRequest === undefined
        ? null
        : { number: newestPullRequest.number, title: newestPullRequest.title },
    deviationList: prepareDeviationList({
      body: issue.body,
      storyCommentList: issue.commentList,
      pullRequestCommentList: pullRequestList.flatMap(({ commentList }) => commentList),
      humanLoginList,
    }),
    agentComment: getAgentComment({ state, item: issue, humanLoginList }),
  };
};
