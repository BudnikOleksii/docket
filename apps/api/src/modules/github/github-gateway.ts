import type { ReadingState } from '@docket/config/src/connection/reading-state';
import type { WritingState } from '@docket/config/src/connection/writing-state';
import type { CommentState } from '@docket/config/src/decision/comment-state';
import type { IssueState } from '@docket/config/src/decision/issue-state';
import type { LabelState } from '@docket/config/src/decision/label-state';
import type { RepositoryFailureCode } from '@docket/config/src/repository/repository-failure-code';
import type { RepositoryName } from '@docket/config/src/repository/repository-name';
import type { RepositoryRefusalCode } from '@docket/config/src/repository/repository-refusal-code';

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
  /** The commit on the base branch; null when it is not known. */
  mergeCommitSha: string | null;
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

interface RepositoryState {
  /** When its last complete reading began; null without one. */
  readAt: string | null;
  failure: RepositoryFailure | null;
}

/** A repository in the list. */
export interface CheckedRepository extends RepositoryName, RepositoryState {}

/** Why the list was not changed. */
export interface RepositoryRefusal {
  code: RepositoryRefusalCode;
  /** With `ALREADY_LISTED` the entry that is there. */
  repository: RepositoryName | null;
  /** With `GITHUB_FAILED`. */
  gitHubFailureCode: RepositoryFailureCode | null;
}

export type RepositoryAddition =
  | { repository: CheckedRepository; refusal?: undefined }
  | { repository?: undefined; refusal: RepositoryRefusal };

export interface RepositoryItems extends RepositoryRules, RepositoryState {
  repository: { owner: string; name: string };
  pullRequestList: MergedPullRequest[];
  openPullRequestList: OpenPullRequest[];
  openIssueList: OpenIssue[];
}

export interface FetchRepositoryOptions {
  owner: string;
  name: string;
  mergedSince: Date;
}

export interface ItemKey {
  owner: string;
  name: string;
  number: number;
}

interface PullRequestHead {
  headSha: string;
  isOpen: boolean;
}

interface PullRequestReading {
  pullRequest: OpenPullRequest;
  rules: RepositoryRules;
}

/** One pull request during one approval. A method that asks GitHub throws a `GitHubError`. */
export interface PullRequestChange {
  /** As Docket is told to read it, whatever the case in the address was. */
  readonly repository: { owner: string; name: string };
  /** What GitHub named last; null when it named none. */
  readonly headSha: string | null;
  /** The state of `approved` after the last request, whether the label counts or not. */
  readonly labelState: LabelState;
  /** Always asks GitHub. Gives nothing when there is no pull request with the number. */
  readHead: () => Promise<PullRequestHead | undefined>;
  /** Everything the rules need, for the head that is the current one after its files were read. */
  read: () => Promise<PullRequestReading>;
  /** A label that is gone already is no failure. */
  removeApproved: () => Promise<void>;
  addApproved: () => Promise<void>;
  /** Keeps the last reading for the queue. */
  store: () => Promise<void>;
}

export interface AnswerRequest {
  /** The exact text of the comment; null when only the label goes. */
  body: string | null;
  isResuming: boolean;
}

interface ItemHead {
  isPullRequest: boolean;
  isOpen: boolean;
}

interface ItemReading {
  item: OpenIssue;
  rules: RepositoryRules;
}

/** One issue or pull request during one answer. A method that asks GitHub throws a `GitHubError`. */
export interface ItemAnswer {
  /** As Docket is told to read it, whatever the case in the address was. */
  readonly repository: { owner: string; name: string };
  /** What this answer did with its comment. */
  readonly commentState: CommentState;
  /** The state of `needs human` after the last request. */
  readonly labelState: LabelState;
  /** Always asks GitHub. Gives nothing when there is no item with the number. */
  readHead: () => Promise<ItemHead | undefined>;
  /** Everything the rules need, as it is before the answer. */
  read: () => Promise<ItemReading>;
  /** Gives who wrote it for GitHub. */
  postComment: () => Promise<{ authorLogin: string | null }>;
  /** A label that is gone already is no failure. */
  removeNeedsHuman: () => Promise<void>;
  /** Keeps the reading for the queue, with what the answer changed. */
  store: () => Promise<void>;
}

export interface IssueRequest {
  /** Both exactly as GitHub gets them. */
  title: string;
  body: string;
}

/** One new issue, created from one pull request. */
export interface IssueCreation {
  /** As Docket is told to read it, whatever the case in the address was. */
  readonly repository: { owner: string; name: string };
  /** What this creation did. */
  readonly issueState: IssueState;
  /** Sends one write and reads nothing. Gives the number, and throws a `GitHubError` without one. */
  create: () => Promise<number>;
}

export interface ConnectedRepository extends RepositoryName {
  reading: ReadingState;
  writing: WritingState;
}

/** What the token can do now. */
export interface Connection {
  /** Null with recorded data and after a failure. */
  login: string | null;
  /** Why nothing is known. */
  failureCode: RepositoryFailureCode | null;
  repositoryList: ConnectedRepository[];
}

export interface GitHubGateway {
  readonly isRecorded: boolean;
  getNow: () => Date;
  /** The list as it is kept: GitHub is not asked. */
  findCheckedList: () => Promise<CheckedRepository[]>;
  /** Asks GitHub every time, only with reads, and stores nothing. */
  fetchConnection: () => Promise<Connection>;
  /** Reads the repository completely and adds it only then. */
  addRepository: (options: FetchRepositoryOptions) => Promise<RepositoryAddition>;
  /** Gives nothing when the repository is not in the list any more, or was not before. */
  removeRepository: (repository: RepositoryName) => Promise<RepositoryRefusal | undefined>;
  /** The merges since `mergedSince` and everything that is open, from one reading. */
  fetchRepositoryList: (mergedSince: Date) => Promise<RepositoryItems[]>;
  /** The same for one repository, or nothing when Docket does not read it. */
  fetchRepository: (options: FetchRepositoryOptions) => Promise<RepositoryItems | undefined>;
  /** The same as it is stored: GitHub is not asked, however old the data is. */
  findStoredRepository: (options: FetchRepositoryOptions) => Promise<RepositoryItems | undefined>;
  /**
   * Gives nothing for a repository that Docket does not read. Changes of the same pull request run
   * one after the other.
   */
  changePullRequest: <T>(
    key: ItemKey,
    change: (pullRequest: PullRequestChange) => Promise<T>,
  ) => Promise<T | undefined>;
  /** The same for an answer, which also waits for an approval of the same pull request. */
  answerItem: <T>(
    key: ItemKey,
    request: AnswerRequest,
    answer: (item: ItemAnswer) => Promise<T>,
  ) => Promise<T | undefined>;
  /** The same for an issue that is created from the pull request; it waits like an answer. */
  createIssue: <T>(
    key: ItemKey,
    request: IssueRequest,
    create: (creation: IssueCreation) => Promise<T>,
  ) => Promise<T | undefined>;
}
