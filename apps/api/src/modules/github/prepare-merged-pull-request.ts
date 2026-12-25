import type { MergedPullRequest } from './github-gateway';
import type { CommentList, FileList, Pull } from './github-response.schema';

import { prepareCommentList } from './prepare-comment-list';

interface PrepareMergedPullRequestOptions {
  pull: Pull;
  mergedAt: string;
  fileList: FileList;
  commentList: CommentList;
}

export const prepareMergedPullRequest = ({
  pull,
  mergedAt,
  fileList,
  commentList,
}: PrepareMergedPullRequestOptions): MergedPullRequest => ({
  number: pull.number,
  title: pull.title,
  url: pull.html_url,
  body: pull.body,
  authorLogin: pull.user?.login ?? null,
  mergedAt,
  headSha: pull.head.sha,
  fileList: fileList.map((file) => ({
    path: file.filename,
    previousPath: file.previous_filename,
    status: file.status,
  })),
  commentList: prepareCommentList(commentList),
});
