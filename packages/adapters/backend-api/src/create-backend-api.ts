import type {
  ApprovalRefusalDto,
  ApprovalResponseDto,
  CommentRefusalDto,
  CommentResponseDto,
  DecisionApproveData,
  ItemNotKnownDto,
  SeenRefusalDto,
} from '@docket/core/src/api-contract/types.gen';
import type {
  BackendApi,
  SeenMarkAnswer,
  SeenMarkOptions,
} from '@docket/core/src/ports/backend-api';

import { createClient, createConfig } from './generated/client';
import { DecisionApiService, ItemApiService, QueueApiService } from './generated/sdk.gen';

interface CreateBackendApiOptions {
  baseUrl?: string;
  timeLimitMs?: number;
  /** A decision is many requests to GitHub, one after the other. */
  decisionTimeLimitMs?: number;
}

const DEFAULT_TIME_LIMIT_MS = 10_000;
export const DEFAULT_DECISION_TIME_LIMIT_MS = 60_000;
const WRITING_HEADERS: DecisionApproveData['headers'] = { 'X-Docket-Request': '1' };
const NO_CONTENT = 204;
const ITEM_NOT_KNOWN: ItemNotKnownDto['code'] = 'ITEM_NOT_KNOWN';
// Objects and not lists, so that the compiler misses none.
const APPROVAL_REFUSAL_CODES: Record<ApprovalRefusalDto['code'], true> = {
  ITEM_NOT_KNOWN: true,
  HEAD_MOVED: true,
  CLOSED: true,
  NOT_REVIEWED: true,
  NOTHING_TO_APPROVE: true,
  APPROVAL_NOT_VALID: true,
  GITHUB_FAILED: true,
};
const COMMENT_REFUSAL_CODES: Record<CommentRefusalDto['code'], true> = {
  ITEM_NOT_KNOWN: true,
  CLOSED: true,
  NOT_AN_ISSUE: true,
  NOT_ANSWERED: true,
  COMMENT_NOT_VALID: true,
  GITHUB_FAILED: true,
};
const SEEN_REFUSAL_CODES: Record<SeenRefusalDto['code'], true> = {
  ITEM_NOT_KNOWN: true,
  NOT_MERGED: true,
  NOT_A_ROW: true,
  KEY_NOT_KNOWN: true,
  HAS_QUESTIONS: true,
};
const COMMENT_STATES: Record<CommentRefusalDto['commentState'], true> = {
  POSTED: true,
  NOT_POSTED: true,
  NOT_KNOWN: true,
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
  checkHasKey(APPROVAL_REFUSAL_CODES, error.code) &&
  'labelState' in error &&
  checkHasKey(LABEL_STATES, error.labelState);

const checkIsCommentRefusal = (error: unknown): error is CommentRefusalDto =>
  typeof error === 'object' &&
  error !== null &&
  'code' in error &&
  checkHasKey(COMMENT_REFUSAL_CODES, error.code) &&
  'commentState' in error &&
  checkHasKey(COMMENT_STATES, error.commentState) &&
  'labelState' in error &&
  checkHasKey(LABEL_STATES, error.labelState);

const checkIsSeenRefusal = (error: unknown): error is SeenRefusalDto =>
  typeof error === 'object' &&
  error !== null &&
  'code' in error &&
  checkHasKey(SEEN_REFUSAL_CODES, error.code);

const checkIsConfirmation = (answer: unknown): answer is ApprovalResponseDto =>
  typeof answer === 'object' &&
  answer !== null &&
  'headSha' in answer &&
  typeof answer.headSha === 'string';

const checkIsPosted = (answer: unknown): answer is CommentResponseDto =>
  typeof answer === 'object' &&
  answer !== null &&
  'isResumed' in answer &&
  typeof answer.isResumed === 'boolean';

export const createBackendApi = ({
  baseUrl = '',
  timeLimitMs = DEFAULT_TIME_LIMIT_MS,
  decisionTimeLimitMs = DEFAULT_DECISION_TIME_LIMIT_MS,
}: CreateBackendApiOptions = {}): BackendApi => {
  const client = createClient(createConfig({ baseUrl }));

  const sendMark = async (
    send: typeof DecisionApiService.decisionMarkSeen | typeof DecisionApiService.decisionUnmarkSeen,
    path: SeenMarkOptions,
  ): Promise<SeenMarkAnswer> => {
    try {
      const { response } = await send({
        client,
        path,
        // Without a body the client drops the media type, and the API then refuses the request.
        body: {},
        headers: WRITING_HEADERS,
        signal: prepareLimitedSignal(timeLimitMs),
        throwOnError: true,
      });

      if (response.status !== NO_CONTENT) {
        throw new TypeError('The answer to the mark cannot be read');
      }

      return undefined;
    } catch (error) {
      if (checkIsSeenRefusal(error)) {
        return error;
      }

      throw error;
    }
  };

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
          signal: prepareLimitedSignal(decisionTimeLimitMs),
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
    commentOnItem: async ({ body, resume, ...path }) => {
      try {
        const { data } = await DecisionApiService.decisionComment({
          client,
          path,
          body: { body, resume },
          headers: WRITING_HEADERS,
          signal: prepareLimitedSignal(decisionTimeLimitMs),
          throwOnError: true,
        });

        if (!checkIsPosted(data)) {
          throw new TypeError('The answer to the comment cannot be read');
        }

        return data;
      } catch (error) {
        if (checkIsCommentRefusal(error)) {
          return error;
        }

        throw error;
      }
    },
    markSeen: async (options) => sendMark(DecisionApiService.decisionMarkSeen, options),
    unmarkSeen: async (options) => sendMark(DecisionApiService.decisionUnmarkSeen, options),
  };
};
