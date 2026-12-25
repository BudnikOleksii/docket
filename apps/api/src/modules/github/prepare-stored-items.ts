import type { RepositoryItems } from './github-gateway';
import type { StoredItem } from './github.repository';
import type { StoredAnswer } from './stored-answer.schema';

import { prepareMergedPullRequest } from './prepare-merged-pull-request';
import { prepareOpenIssue, prepareOpenPullRequest } from './prepare-open-item';

type PreparedItems = Pick<
  RepositoryItems,
  'openIssueList' | 'openPullRequestList' | 'pullRequestList'
>;

const joinPageList = <T>(pageList: readonly StoredAnswer<T[]>[] | null): T[] =>
  (pageList ?? []).flatMap(({ data }) => data);

export const prepareStoredItems = (
  itemList: readonly StoredItem[],
  mergedSince: Date,
): PreparedItems => ({
  pullRequestList: itemList.flatMap(({ mergedAt, answers }) =>
    'pull' in answers && mergedAt !== null && mergedAt >= mergedSince
      ? [
          prepareMergedPullRequest({
            pull: answers.pull,
            mergedAt: answers.pull.merged_at ?? mergedAt.toISOString(),
            fileList: joinPageList(answers.filePageList),
            commentList: joinPageList(answers.commentPageList),
          }),
        ]
      : [],
  ),
  openPullRequestList: itemList.flatMap(({ answers }) =>
    'openPull' in answers
      ? [
          prepareOpenPullRequest({
            pull: answers.openPull,
            fileList: joinPageList(answers.filePageList),
            commentList: joinPageList(answers.commentPageList),
            eventList: joinPageList(answers.eventPageList),
            activityList: answers.activity?.data ?? [],
          }),
        ]
      : [],
  ),
  openIssueList: itemList.flatMap(({ answers }) =>
    'issue' in answers
      ? [
          prepareOpenIssue({
            issue: answers.issue,
            commentList: joinPageList(answers.commentPageList),
            eventList: joinPageList(answers.eventPageList),
          }),
        ]
      : [],
  ),
});
