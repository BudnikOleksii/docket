import type { RepositoryFailureCode } from '@docket/config/src/repository/repository-failure-code';

export interface ChangedFile {
  path: string;
  previousPath?: string | undefined;
  status: string;
}

export interface MergedFile extends ChangedFile {
  /** Added and deleted lines; null when they are not known. */
  lineCount: number | null;
}

export interface ReviewedFile extends ChangedFile {
  /** Added and deleted lines. */
  lineCount: number;
}

/** With what a page needs to show it. */
export interface DiffFile extends ReviewedFile {
  addedCount: number;
  deletedCount: number;
  patch: string | null;
}

export interface PullRequestComment {
  id: number;
  authorLogin: string | null;
  createdAt: string;
  body: string;
}

export interface MergedPullRequest {
  number: number;
  title: string;
  url: string;
  body: string | null;
  authorLogin: string | null;
  mergedAt: string;
  headSha: string;
  /** The commit on the base branch; null when it is not known. */
  mergeCommitSha: string | null;
  fileList: MergedFile[];
  commentList: PullRequestComment[];
}

interface RepositoryFailure {
  code: RepositoryFailureCode;
  since: string;
  limitEndsAt: string | null;
}

export interface RepositoryMerges {
  repository: { owner: string; name: string };
  readAt: string | null;
  failure: RepositoryFailure | null;
  humanLoginList: string[];
  pullRequestList: MergedPullRequest[];
}

export interface LabelEvent {
  labelName: string;
  actorLogin: string | null;
  createdAt: string;
}

export interface OpenIssue {
  number: number;
  title: string;
  url: string;
  /** Null when it has none or when it is not known. */
  body: string | null;
  createdAt: string;
  labelNameList: string[];
  labelEventList: LabelEvent[];
  commentList: PullRequestComment[];
}

export interface OpenPullRequest extends OpenIssue {
  authorLogin: string | null;
  isDraft: boolean;
  isFromFork: boolean;
  branch: string;
  headSha: string;
  headPushedAt: string | null;
  fileList: DiffFile[];
}

interface LabelNames {
  approved: string;
  needsHuman: string;
  needsInput: string;
}

export interface RepositoryItems extends RepositoryMerges {
  labelNames: LabelNames;
  riskyPathList: string[];
  branchPrefix: string | null;
  openPullRequestList: OpenPullRequest[];
  openIssueList: OpenIssue[];
}
