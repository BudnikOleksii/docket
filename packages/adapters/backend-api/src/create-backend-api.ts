import type { ItemNotKnownDto } from '@docket/core/src/api-contract/types.gen';
import type { BackendApi } from '@docket/core/src/ports/backend-api';

import { createClient, createConfig } from './generated/client';
import { ItemApiService, QueueApiService } from './generated/sdk.gen';

interface CreateBackendApiOptions {
  baseUrl?: string;
  timeLimitMs?: number;
}

const DEFAULT_TIME_LIMIT_MS = 10_000;
const ITEM_NOT_KNOWN: ItemNotKnownDto['code'] = 'ITEM_NOT_KNOWN';

const prepareLimitedSignal = (timeLimitMs: number, callerSignal?: AbortSignal): AbortSignal => {
  const timeLimitSignal = AbortSignal.timeout(timeLimitMs);

  return callerSignal === undefined
    ? timeLimitSignal
    : AbortSignal.any([callerSignal, timeLimitSignal]);
};

const checkIsItemNotKnown = (error: unknown): error is ItemNotKnownDto =>
  typeof error === 'object' && error !== null && 'code' in error && error.code === ITEM_NOT_KNOWN;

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
    fetchItem: async ({ signal, ...path }) => {
      try {
        const { data } = await ItemApiService.itemFind({
          client,
          path,
          signal: prepareLimitedSignal(timeLimitMs, signal),
          throwOnError: true,
        });

        return data;
      } catch (error) {
        if (checkIsItemNotKnown(error)) {
          return error;
        }

        throw error;
      }
    },
  };
};
