import type { QueueResponseDto } from '../api-contract/types.gen';

export interface FetchQueueOptions {
  timeZone: string;
  signal?: AbortSignal;
}

export interface BackendApi {
  fetchQueue: (options: FetchQueueOptions) => Promise<QueueResponseDto>;
}
