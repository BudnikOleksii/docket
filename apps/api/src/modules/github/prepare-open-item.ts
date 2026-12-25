import type { OpenIssue, OpenPullRequest } from './github-gateway';
import type {
  ActivityList,
  CommentList,
  EventList,
  Issue,
  OpenFileList,
  OpenPull,
} from './github-response.schema';

import { checkIsFromFork } from './check-is-from-fork';
import { prepareCommentList } from './prepare-comment-list';

interface PrepareOpenIssueOptions {
  issue: Pick<Issue, 'body' | 'created_at' | 'html_url' | 'labels' | 'number' | 'title'>;
  commentList: CommentList;
  eventList: EventList;
}

interface PrepareOpenPullRequestOptions {
  pull: OpenPull;
  fileList: OpenFileList;
  commentList: CommentList;
  eventList: EventList;
  activityList: ActivityList;
}

const LABELED_EVENT = 'labeled';

export const prepareOpenIssue = ({
  issue,
  commentList,
  eventList,
}: PrepareOpenIssueOptions): OpenIssue => ({
  number: issue.number,
  title: issue.title,
  url: issue.html_url,
  body: issue.body ?? null,
  createdAt: issue.created_at,
  labelNameList: issue.labels.map(({ name }) => name),
  labelEventList: eventList.flatMap(({ event, label, actor, created_at: createdAt }) =>
    event === LABELED_EVENT && label !== undefined
      ? [{ labelName: label.name, actorLogin: actor?.login ?? null, createdAt }]
      : [],
  ),
  commentList: prepareCommentList(commentList),
});

const getHeadPushedAt = ({ head }: OpenPull, activityList: ActivityList): string | null =>
  activityList.find(({ ref, after }) => ref === `refs/heads/${head.ref}` && after === head.sha)
    ?.timestamp ?? null;

export const prepareOpenPullRequest = ({
  pull,
  fileList,
  commentList,
  eventList,
  activityList,
}: PrepareOpenPullRequestOptions): OpenPullRequest => {
  const isFromFork = checkIsFromFork(pull);

  return {
    ...prepareOpenIssue({ issue: pull, commentList, eventList }),
    authorLogin: pull.user?.login ?? null,
    isDraft: pull.draft,
    isFromFork,
    branch: pull.head.ref,
    headSha: pull.head.sha,
    headPushedAt: isFromFork ? null : getHeadPushedAt(pull, activityList),
    fileList: fileList.map((file) => ({
      path: file.filename,
      previousPath: file.previous_filename,
      status: file.status,
      addedCount: file.additions,
      deletedCount: file.deletions,
      lineCount: file.additions + file.deletions,
      patch: file.patch ?? null,
    })),
  };
};
