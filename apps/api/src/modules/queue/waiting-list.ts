import type { WaitingReasonCode } from '@docket/config/src/queue/waiting-reason-code';
import { WAITING_REASON_CODE } from '@docket/config/src/queue/waiting-reason-code';

import type { WaitingItemDto } from './dtos/waiting-item.dto';
import type { OpenIssue, RepositoryItems } from './queue-input.types';
import type { WaitingState } from './waiting-reasons';

import { findStory, getPullRequestListOf } from './story-link';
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

const compareWaitingItem = (left: WaitingItemDto, right: WaitingItemDto): number =>
  Date.parse(left.waitingSince) - Date.parse(right.waitingSince) || left.number - right.number;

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
      state: getPullRequestState({ pullRequest, story, rules: repository }),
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
