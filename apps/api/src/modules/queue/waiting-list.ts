import type { WaitingReasonCode } from '@docket/config/src/queue/waiting-reason-code';
import { WAITING_REASON_CODE } from '@docket/config/src/queue/waiting-reason-code';

import type { WaitingItemDto } from './dtos/waiting-item.dto';
import type { OpenIssue, OpenPullRequest, RepositoryItems } from './queue-input.types';
import type { WaitingState } from './waiting-reasons';

import { checkIsMarked } from './afk-marker';
import { getTrustedCommentList } from './human-comments';
import { findStory, getPullRequestListOf } from './story-link';
import { getIssueState, getPullRequestState } from './waiting-reasons';

interface WaitingEntry<T extends OpenIssue> {
  item: T;
  state: WaitingState | undefined;
}

const LAST_INDEX = -1;

const REASON_ORDER: readonly WaitingReasonCode[] = [
  WAITING_REASON_CODE.ApprovalNeeded,
  WAITING_REASON_CODE.DeviationToAccept,
  WAITING_REASON_CODE.AgentStopped,
  WAITING_REASON_CODE.QuestionToAnswer,
];

const getRank = ({ state }: WaitingEntry<OpenIssue>): number =>
  state === undefined ? REASON_ORDER.length : REASON_ORDER.indexOf(state.reason.code);

const compareWaitingItem = (left: WaitingItemDto, right: WaitingItemDto): number =>
  Date.parse(left.waitingSince) - Date.parse(right.waitingSince) || left.number - right.number;

/** The owner has the last word on it, so the agent has the next turn. */
const checkIsPullRequestAnswered = (
  { commentList }: OpenPullRequest,
  { waitingSince }: WaitingState,
  humanLoginList: readonly string[],
): boolean => {
  const last = getTrustedCommentList(commentList, humanLoginList).at(LAST_INDEX);

  return (
    last !== undefined &&
    !checkIsMarked(last.body) &&
    Date.parse(last.createdAt) > Date.parse(waitingSince)
  );
};

/** Only the queue leaves an answered one out: its page keeps the reason and the approval. */
const getQueuedState = (
  pullRequest: OpenPullRequest,
  story: OpenIssue | undefined,
  rules: RepositoryItems,
): WaitingState | undefined => {
  const state = getPullRequestState({ pullRequest, story, rules });

  return state !== undefined && checkIsPullRequestAnswered(pullRequest, state, rules.humanLoginList)
    ? undefined
    : state;
};

const prepareEntryList = (repository: RepositoryItems): WaitingEntry<OpenIssue>[] => {
  const { openIssueList, openPullRequestList } = repository;
  const issueEntryList = openIssueList.map((issue) => ({
    item: issue,
    state: getIssueState({
      issue,
      pullRequestList: getPullRequestListOf(issue, repository),
      rules: repository,
    }),
  }));
  const pullRequestEntryList = openPullRequestList.map((pullRequest) => {
    const story = findStory(pullRequest, repository);

    return {
      item: pullRequest,
      state: getQueuedState(pullRequest, story, repository),
      story: issueEntryList.find(({ item }) => item === story),
    };
  });

  return [
    ...issueEntryList.filter((issueEntry) =>
      pullRequestEntryList.every(
        (entry) => entry.story !== issueEntry || getRank(issueEntry) <= getRank(entry),
      ),
    ),
    ...pullRequestEntryList.filter(
      (entry) => entry.story === undefined || getRank(entry) < getRank(entry.story),
    ),
  ];
};

export const prepareWaitingList = (repositoryList: readonly RepositoryItems[]): WaitingItemDto[] =>
  repositoryList
    .flatMap((repositoryItems) =>
      prepareEntryList(repositoryItems).flatMap(({ item: { number, title, url }, state }) =>
        state === undefined
          ? []
          : [{ repository: repositoryItems.repository, number, title, url, ...state }],
      ),
    )
    .toSorted(compareWaitingItem);
