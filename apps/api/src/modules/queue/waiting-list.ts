import type { WaitingReasonCode } from '@docket/config/src/queue/waiting-reason-code';
import { WAITING_REASON_CODE } from '@docket/config/src/queue/waiting-reason-code';

import type { WaitingItemDto } from './dtos/waiting-item.dto';
import type { OpenIssue, OpenPullRequest, RepositoryItems } from './queue-input.types';
import type { WaitingState } from './waiting-reasons';

import { getIssueState, getPullRequestState } from './waiting-reasons';

interface WaitingEntry<T extends OpenIssue> {
  item: T;
  state: WaitingState | undefined;
}

const REASON_ORDER: readonly WaitingReasonCode[] = [
  WAITING_REASON_CODE.ApprovalNeeded,
  WAITING_REASON_CODE.DeviationToAccept,
  WAITING_REASON_CODE.AgentStopped,
  WAITING_REASON_CODE.QuestionToAnswer,
];

const getRank = ({ state }: WaitingEntry<OpenIssue>): number =>
  state === undefined ? REASON_ORDER.length : REASON_ORDER.indexOf(state.reason.code);

const checkIsPullRequestOf = (
  { isFromFork, branch }: OpenPullRequest,
  { number }: OpenIssue,
  branchPrefix: string | null,
): boolean =>
  branchPrefix !== null && !isFromFork && branch.startsWith(`${branchPrefix}${number}/`);

const compareWaitingItem = (left: WaitingItemDto, right: WaitingItemDto): number =>
  Date.parse(left.waitingSince) - Date.parse(right.waitingSince) || left.number - right.number;

const prepareEntryList = (repository: RepositoryItems): WaitingEntry<OpenIssue>[] => {
  const { openIssueList, openPullRequestList, branchPrefix } = repository;
  const issueEntryList = openIssueList.map((issue) => ({
    item: issue,
    state: getIssueState({
      issue,
      pullRequestList: openPullRequestList.filter((pullRequest) =>
        checkIsPullRequestOf(pullRequest, issue, branchPrefix),
      ),
      rules: repository,
    }),
  }));
  const pullRequestEntryList = openPullRequestList.map((pullRequest) => {
    const story = issueEntryList.find(({ item }) =>
      checkIsPullRequestOf(pullRequest, item, branchPrefix),
    );
    const state = getPullRequestState({ pullRequest, story: story?.item, rules: repository });

    return { item: pullRequest, state, story };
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
