import type {
  ApprovalRefusalDto,
  ApprovalResponseDto,
  CheckedRepositoryDto,
  CommentRefusalDto,
  CommentResponseDto,
  ConnectionResponseDto,
  IssueRefusalDto,
  ItemNotKnownDto,
  ItemResponseDto,
  MergedItemResponseDto,
  OpenIssueResponseDto,
  QueueResponseDto,
  RepositoryListResponseDto,
  RepositoryRefusalDto,
  SeenRefusalDto,
} from '../api-contract/types.gen';

export interface FetchQueueOptions {
  timeZone: string;
  signal?: AbortSignal;
}

export interface FetchItemOptions {
  owner: string;
  repo: string;
  /** As it is in the address. */
  number: string;
  signal?: AbortSignal;
}

export interface FetchRepositoryListOptions {
  signal?: AbortSignal;
}

export interface FetchConnectionOptions {
  signal?: AbortSignal;
}

/** That Docket does not know an item is an answer too, and not a failure. */
export type ItemAnswer =
  | ItemNotKnownDto
  | ItemResponseDto
  | MergedItemResponseDto
  | OpenIssueResponseDto;

export interface ApproveItemOptions {
  owner: string;
  repo: string;
  /** As it is in the address. */
  number: string;
  /** The full SHA of the commit that the user has read. */
  headSha: string;
}

/** A refusal is an answer too. When the call rejects, nobody knows what happened. */
export type ApprovalAnswer = ApprovalRefusalDto | ApprovalResponseDto;

export interface CommentOnItemOptions {
  owner: string;
  repo: string;
  /** As it is in the address. */
  number: string;
  /** Posted character by character. Null only removes the label, for a comment that is posted already. */
  body: string | null;
  /** Remove the label that stops the agent after the comment. */
  resume: boolean;
}

/** As with an approval, a refusal is an answer, and a call that rejects says that nobody knows. */
export type CommentAnswer = CommentRefusalDto | CommentResponseDto;

export interface SeenMarkOptions {
  owner: string;
  repo: string;
  /** As it is in the address. */
  number: string;
  /** The key of a question, or the one of the whole row. */
  itemKey: string;
}

/** Nothing when it is saved. As with an approval, a call that rejects says that nobody knows. */
export type SeenMarkAnswer = SeenRefusalDto | undefined;

export interface CreateIssueOptions extends SeenMarkOptions {
  /** Sent to GitHub character by character, like the text. */
  title: string;
  body: string;
}

/** The number of the new issue, or a refusal. A call that rejects says that nobody knows. */
export type IssueAnswer = IssueRefusalDto | number;

export interface RepositoryOptions {
  owner: string;
  name: string;
}

/** The new entry, maybe with another name. A call that rejects says that nobody knows. */
export type AddRepositoryAnswer = CheckedRepositoryDto | RepositoryRefusalDto;

/** The data is recorded, so nothing can be removed. */
export type RemovalRefusal = RepositoryRefusalDto & { code: 'RECORDED_DATA' };

/** Nothing when it is not in the list. A call that rejects says that nobody knows. */
export type RemoveRepositoryAnswer = RemovalRefusal | undefined;

/**
 * A call that fails rejects with an `ApiProblemError`, which says why, and with nothing of the
 * answer. Only a call that its own signal ended rejects with the error of that signal.
 */
export interface BackendApi {
  fetchQueue: (options: FetchQueueOptions) => Promise<QueueResponseDto>;
  fetchItem: (options: FetchItemOptions) => Promise<ItemAnswer>;
  fetchRepositoryList: (options?: FetchRepositoryListOptions) => Promise<RepositoryListResponseDto>;
  /** A refused token is an answer too. Docket asks GitHub every time, so it is not asked often. */
  fetchConnection: (options?: FetchConnectionOptions) => Promise<ConnectionResponseDto>;
  /** Docket reads the repository completely before it answers. */
  addRepository: (options: RepositoryOptions) => Promise<AddRepositoryAnswer>;
  /** Changes nothing on GitHub. */
  removeRepository: (options: RepositoryOptions) => Promise<RemoveRepositoryAnswer>;
  approveItem: (options: ApproveItemOptions) => Promise<ApprovalAnswer>;
  commentOnItem: (options: CommentOnItemOptions) => Promise<CommentAnswer>;
  markSeen: (options: SeenMarkOptions) => Promise<SeenMarkAnswer>;
  /** With the key of the whole row it removes every mark of the item. */
  unmarkSeen: (options: SeenMarkOptions) => Promise<SeenMarkAnswer>;
  /** After a success the question or the row is marked too. */
  createIssue: (options: CreateIssueOptions) => Promise<IssueAnswer>;
}
