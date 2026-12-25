import type { BackendApi } from '@docket/core/src/ports/backend-api';

import { createClient, createConfig } from './generated/client';
import { QueueApiService } from './generated/sdk.gen';

interface CreateBackendApiOptions {
  baseUrl?: string;
  timeLimitMs?: number;
}

const DEFAULT_TIME_LIMIT_MS = 10_000;

const prepareLimitedSignal = (timeLimitMs: number, callerSignal?: AbortSignal): AbortSignal => {
  const timeLimitSignal = AbortSignal.timeout(timeLimitMs);

  return callerSignal === undefined
    ? timeLimitSignal
    : AbortSignal.any([callerSignal, timeLimitSignal]);
};

export const createBackendApi = ({
  baseUrl = '',
  timeLimitMs = DEFAULT_TIME_LIMIT_MS,
}: CreateBackendApiOptions = {}): BackendApi => {
  const client = createClient(createConfig({ baseUrl }));

  return {
    fetchQueue: async ({ timeZone, signal }) => {
      const { data } = await QueueApiService.queueList({
        client,
        query: { timeZone },
        signal: prepareLimitedSignal(timeLimitMs, signal),
        throwOnError: true,
      });

      return data;
    },
  };
};
