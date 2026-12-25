import type {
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

export interface BackendApi {
  fetchQueue: (options: FetchQueueOptions) => Promise<QueueResponseDto>;
  fetchItem: (options: FetchItemOptions) => Promise<ItemAnswer>;
}
