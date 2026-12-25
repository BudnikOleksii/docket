import type { BackendApi } from '@docket/core/src/ports/backend-api';

import { createClient, createConfig } from './generated/client';
import { QueueApiService } from './generated/sdk.gen';

interface CreateBackendApiOptions {
  baseUrl?: string;
}

export const createBackendApi = ({ baseUrl = '' }: CreateBackendApiOptions = {}): BackendApi => {
  const client = createClient(createConfig({ baseUrl }));

  return {
    fetchQueue: async ({ timeZone, signal }) => {
      const { data } = await QueueApiService.queueList({
        client,
        query: { timeZone },
        signal: signal ?? null,
        throwOnError: true,
      });

      return data;
    },
  };
};
