import type { RepositoryFailureCode } from '@docket/config/src/repository/repository-failure-code';

export const GITHUB_GATEWAY = Symbol('GITHUB_GATEWAY');

interface ChangedFile {
  path: string;
  previousPath?: string | undefined;
  status: string;
}

interface MergedFile extends ChangedFile {
  /** Added and deleted lines; null when they are not known. */
  lineCount: number | null;
}

interface ReviewedFile extends ChangedFile {
  addedCount: number;
  deletedCount: number;
  /** Added and deleted lines. */
  lineCount: number;
  /** The unified diff without a file header; null when GitHub sends none. */
  patch: string | null;
}

interface IssueComment {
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
  fileList: MergedFile[];
  commentList: IssueComment[];
}

interface LabelEvent {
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
  commentList: IssueComment[];
}

export interface OpenPullRequest extends OpenIssue {
  authorLogin: string | null;
  isDraft: boolean;
  isFromFork: boolean;
  branch: string;
  headSha: string;
  /** Null when it is not known. */
  headPushedAt: string | null;
  fileList: ReviewedFile[];
}

/** What `afk.config.json` of a repository says. */
export interface RepositoryRules {
  humanLoginList: string[];
  labelNames: { approved: string; needsHuman: string; needsInput: string };
  riskyPathList: string[];
  branchPrefix: string | null;
}

interface RepositoryFailure {
  code: RepositoryFailureCode;
  since: string;
  limitEndsAt: string | null;
}

export interface RepositoryItems extends RepositoryRules {
  repository: { owner: string; name: string };
  readAt: string | null;
  failure: RepositoryFailure | null;
  pullRequestList: MergedPullRequest[];
  openPullRequestList: OpenPullRequest[];
  openIssueList: OpenIssue[];
}

export interface FetchRepositoryOptions {
  owner: string;
  name: string;
  mergedSince: Date;
}

export interface GitHubGateway {
  getNow: () => Date;
  /** The merges since `mergedSince` and everything that is open, from one reading. */
  fetchRepositoryList: (mergedSince: Date) => Promise<RepositoryItems[]>;
  /** The same for one repository, or nothing when Docket does not read it. */
  fetchRepository: (options: FetchRepositoryOptions) => Promise<RepositoryItems | undefined>;
}
