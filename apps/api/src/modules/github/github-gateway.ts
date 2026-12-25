import type { RepositoryFailureCode } from '@docket/config/src/repository/repository-failure-code';

export const GITHUB_GATEWAY = Symbol('GITHUB_GATEWAY');

interface ChangedFile {
  path: string;
  previousPath?: string | undefined;
  status: string;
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
  fileList: ChangedFile[];
  commentList: IssueComment[];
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

export interface GitHubGateway {
  getNow: () => Date;
  fetchMergedList: (mergedSince: Date) => Promise<RepositoryMerges[]>;
}
