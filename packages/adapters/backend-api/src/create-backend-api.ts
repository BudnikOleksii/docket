import type {
  ApprovalRefusalDto,
  ApprovalResponseDto,
  DecisionApproveData,
  ItemNotKnownDto,
} from '@docket/core/src/api-contract/types.gen';
import type { BackendApi } from '@docket/core/src/ports/backend-api';

import { createClient, createConfig } from './generated/client';
import { DecisionApiService, ItemApiService, QueueApiService } from './generated/sdk.gen';

interface CreateBackendApiOptions {
  baseUrl?: string;
  timeLimitMs?: number;
  /** An approval is many requests to GitHub, one after the other. */
  approvalTimeLimitMs?: number;
}

const DEFAULT_TIME_LIMIT_MS = 10_000;
const DEFAULT_APPROVAL_TIME_LIMIT_MS = 60_000;
const WRITING_HEADERS: DecisionApproveData['headers'] = { 'X-Docket-Request': '1' };
const ITEM_NOT_KNOWN: ItemNotKnownDto['code'] = 'ITEM_NOT_KNOWN';
// Objects and not lists, so that the compiler misses none.
const REFUSAL_CODES: Record<ApprovalRefusalDto['code'], true> = {
  ITEM_NOT_KNOWN: true,
  HEAD_MOVED: true,
  CLOSED: true,
  NOT_REVIEWED: true,
  NOTHING_TO_APPROVE: true,
  APPROVAL_NOT_VALID: true,
  GITHUB_FAILED: true,
};
const LABEL_STATES: Record<ApprovalRefusalDto['labelState'], true> = {
  SET: true,
  NOT_SET: true,
  NOT_KNOWN: true,
};

const prepareLimitedSignal = (timeLimitMs: number, callerSignal?: AbortSignal): AbortSignal => {
  const timeLimitSignal = AbortSignal.timeout(timeLimitMs);

  return callerSignal === undefined
    ? timeLimitSignal
    : AbortSignal.any([callerSignal, timeLimitSignal]);
};

const checkIsItemNotKnown = (error: unknown): error is ItemNotKnownDto =>
  typeof error === 'object' && error !== null && 'code' in error && error.code === ITEM_NOT_KNOWN;

const checkHasKey = (record: object, key: unknown): boolean =>
  typeof key === 'string' && Object.hasOwn(record, key);

const checkIsApprovalRefusal = (error: unknown): error is ApprovalRefusalDto =>
  typeof error === 'object' &&
  error !== null &&
  'code' in error &&
  checkHasKey(REFUSAL_CODES, error.code) &&
  'labelState' in error &&
  checkHasKey(LABEL_STATES, error.labelState);

const checkIsConfirmation = (answer: unknown): answer is ApprovalResponseDto =>
  typeof answer === 'object' &&
  answer !== null &&
  'headSha' in answer &&
  typeof answer.headSha === 'string';

export const createBackendApi = ({
  baseUrl = '',
  timeLimitMs = DEFAULT_TIME_LIMIT_MS,
  approvalTimeLimitMs = DEFAULT_APPROVAL_TIME_LIMIT_MS,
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
    approveItem: async ({ headSha, ...path }) => {
      try {
        const { data } = await DecisionApiService.decisionApprove({
          client,
          path,
          body: { headSha },
          headers: WRITING_HEADERS,
          signal: prepareLimitedSignal(approvalTimeLimitMs),
          throwOnError: true,
        });

        if (!checkIsConfirmation(data)) {
          throw new TypeError('The confirmation of the approval cannot be read');
        }

        return data;
      } catch (error) {
        if (checkIsApprovalRefusal(error)) {
          return error;
        }

        throw error;
      }
    },
  };
};
