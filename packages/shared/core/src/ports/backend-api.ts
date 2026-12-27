import type {
  ApprovalRefusalDto,
  ApprovalResponseDto,
  CommentRefusalDto,
  CommentResponseDto,
  ItemNotKnownDto,
  ItemResponseDto,
  MergedItemResponseDto,
  OpenIssueResponseDto,
  QueueResponseDto,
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

/** A refusal is an answer too. Without a readable answer nobody knows what happened, and the call rejects. */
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

export interface BackendApi {
  fetchQueue: (options: FetchQueueOptions) => Promise<QueueResponseDto>;
  fetchItem: (options: FetchItemOptions) => Promise<ItemAnswer>;
  approveItem: (options: ApproveItemOptions) => Promise<ApprovalAnswer>;
  commentOnItem: (options: CommentOnItemOptions) => Promise<CommentAnswer>;
}
