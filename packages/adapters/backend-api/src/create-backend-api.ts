import type {
  ApprovalRefusalDto,
  ApprovalResponseDto,
  CheckedRepositoryDto,
  CommentRefusalDto,
  CommentResponseDto,
  DecisionApproveData,
  ConnectionResponseDto,
  IssueRefusalDto,
  IssueResponseDto,
  ItemNotKnownDto,
  QueueResponseDto,
  RepositoryListResponseDto,
  RepositoryRefusalDto,
  SeenRefusalDto,
} from '@docket/core/src/api-contract/types.gen';
import type {
  BackendApi,
  ItemAnswer,
  RemovalRefusal,
  SeenMarkAnswer,
  SeenMarkOptions,
} from '@docket/core/src/ports/backend-api';
import {
  API_PROBLEM_KIND,
  ApiProblemError,
} from '@docket/core/src/primitives/api-problem/api-problem';

import { createClient, createConfig } from './generated/client';
import {
  ConnectionApiService,
  DecisionApiService,
  ItemApiService,
  QueueApiService,
  RepositoryApiService,
} from './generated/sdk.gen';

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
const RECORDED_DATA: RemovalRefusal['code'] = 'RECORDED_DATA';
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
const ISSUE_REFUSAL_CODES: Record<IssueRefusalDto['code'], true> = {
  ...SEEN_REFUSAL_CODES,
  ISSUE_EXISTS: true,
  GITHUB_FAILED: true,
  NOT_STORED: true,
};
const ISSUE_STATES: Record<IssueRefusalDto['issueState'], true> = {
  CREATED: true,
  NOT_CREATED: true,
  NOT_KNOWN: true,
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

const REPOSITORY_REFUSAL_CODES: Record<RepositoryRefusalDto['code'], true> = {
  RECORDED_DATA: true,
  ALREADY_LISTED: true,
  GITHUB_FAILED: true,
};
const GITHUB_FAILURE_CODES: Record<NonNullable<RepositoryRefusalDto['gitHubFailureCode']>, true> = {
  GITHUB_NOT_ANSWERING: true,
  TOKEN_REFUSED: true,
  LIMIT_REACHED: true,
  ACCESS_DENIED: true,
  CONFIG_NOT_READABLE: true,
  ANSWER_NOT_READABLE: true,
};

const prepareLimitedSignal = (timeLimitMs: number, callerSignal?: AbortSignal): AbortSignal => {
  const timeLimitSignal = AbortSignal.timeout(timeLimitMs);

  return callerSignal === undefined
    ? timeLimitSignal
    : AbortSignal.any([callerSignal, timeLimitSignal]);
};

const checkIsItemNotKnown = (error: unknown): error is ItemNotKnownDto =>
  typeof error === 'object' &&
  error !== null &&
  'code' in error &&
  error.code === ITEM_NOT_KNOWN &&
  'repository' in error;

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

const checkIsIssueRefusal = (error: unknown): error is IssueRefusalDto =>
  typeof error === 'object' &&
  error !== null &&
  'code' in error &&
  checkHasKey(ISSUE_REFUSAL_CODES, error.code) &&
  'issueState' in error &&
  checkHasKey(ISSUE_STATES, error.issueState);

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

const checkIsCreated = (answer: unknown): answer is IssueResponseDto =>
  typeof answer === 'object' &&
  answer !== null &&
  'issueNumber' in answer &&
  typeof answer.issueNumber === 'number';

const checkHasRepositoryName = (value: unknown): value is { owner: string; name: string } =>
  typeof value === 'object' &&
  value !== null &&
  'owner' in value &&
  typeof value.owner === 'string' &&
  'name' in value &&
  typeof value.name === 'string';

const checkIsRepositoryRefusal = (error: unknown): error is RepositoryRefusalDto =>
  typeof error === 'object' &&
  error !== null &&
  'code' in error &&
  checkHasKey(REPOSITORY_REFUSAL_CODES, error.code) &&
  'repository' in error &&
  (error.repository === null || checkHasRepositoryName(error.repository)) &&
  'gitHubFailureCode' in error &&
  (error.gitHubFailureCode === null || checkHasKey(GITHUB_FAILURE_CODES, error.gitHubFailureCode));

/** The one refusal of a removal. */
const checkIsRemovalRefusal = (error: unknown): error is RemovalRefusal =>
  checkIsRepositoryRefusal(error) && error.code === RECORDED_DATA;

const checkIsEntry = (answer: unknown): answer is CheckedRepositoryDto =>
  checkHasRepositoryName(answer) &&
  'readAt' in answer &&
  (answer.readAt === null || typeof answer.readAt === 'string') &&
  'failure' in answer &&
  typeof answer.failure === 'object';

const checkIsQueue = (answer: unknown): answer is QueueResponseDto =>
  typeof answer === 'object' &&
  answer !== null &&
  'repositoryList' in answer &&
  Array.isArray(answer.repositoryList) &&
  'waitingList' in answer &&
  Array.isArray(answer.waitingList) &&
  'dayList' in answer &&
  Array.isArray(answer.dayList);

const checkIsItem = (answer: unknown): answer is Exclude<ItemAnswer, ItemNotKnownDto> =>
  typeof answer === 'object' &&
  answer !== null &&
  'state' in answer &&
  typeof answer.state === 'string';

const checkHasRepositoryList = (
  answer: unknown,
): answer is { isRecorded: boolean; repositoryList: unknown[] } =>
  typeof answer === 'object' &&
  answer !== null &&
  'isRecorded' in answer &&
  typeof answer.isRecorded === 'boolean' &&
  'repositoryList' in answer &&
  Array.isArray(answer.repositoryList);

const checkIsRepositoryList = (answer: unknown): answer is RepositoryListResponseDto =>
  checkHasRepositoryList(answer);

const checkIsConnection = (answer: unknown): answer is ConnectionResponseDto =>
  checkHasRepositoryList(answer);

const checkIsNoContent = (answer: unknown): answer is undefined => answer === undefined;

const checkIsNever = (_error: unknown): _error is never => false;

interface ClientResult {
  data?: unknown;
  /** The body of an answer with an error status, or what ended the request. */
  error?: unknown;
  response?: Response;
}

interface AnswerChecks<Answer, Refusal> {
  /** It gets nothing for an answer with the status 204. */
  checkIsAnswer: (answer: unknown) => answer is Answer;
  checkIsRefusal: (error: unknown) => error is Refusal;
}

interface RunRequestOptions<Answer, Refusal> extends AnswerChecks<Answer, Refusal> {
  send: (signal: AbortSignal) => Promise<ClientResult>;
  timeLimitMs: number;
  callerSignal?: AbortSignal | undefined;
}

/** The body of an answer is never an `Error`: this one ended the request while it was read. */
const checkIsBrokenOff = (error: unknown): boolean =>
  error instanceof Error && !(error instanceof SyntaxError);

/** The one place that tells apart why a request failed. */
const getAnswer = <Answer, Refusal>(
  { data, error, response }: ClientResult,
  { checkIsAnswer, checkIsRefusal }: AnswerChecks<Answer, Refusal>,
): Answer | Refusal => {
  if (response === undefined || checkIsBrokenOff(error)) {
    throw new ApiProblemError({ kind: API_PROBLEM_KIND.NoAnswer }, { cause: error });
  }

  if (!response.ok) {
    if (checkIsRefusal(error)) {
      return error;
    }

    throw new ApiProblemError({ kind: API_PROBLEM_KIND.ErrorStatus, status: response.status });
  }

  const answer = response.status === NO_CONTENT ? undefined : data;

  if (error !== undefined || !checkIsAnswer(answer)) {
    throw new ApiProblemError({ kind: API_PROBLEM_KIND.NotReadable });
  }

  return answer;
};

const runRequest = async <Answer, Refusal>({
  send,
  timeLimitMs,
  callerSignal,
  ...checks
}: RunRequestOptions<Answer, Refusal>): Promise<Answer | Refusal> => {
  const result = await send(prepareLimitedSignal(timeLimitMs, callerSignal));

  if (result.error !== undefined && callerSignal?.aborted === true) {
    throw result.error;
  }

  return getAnswer(result, checks);
};

export const createBackendApi = ({
  baseUrl = '',
  timeLimitMs = DEFAULT_TIME_LIMIT_MS,
  decisionTimeLimitMs = DEFAULT_DECISION_TIME_LIMIT_MS,
}: CreateBackendApiOptions = {}): BackendApi => {
  // Every answer of the API is JSON. By its media type the client would give another one unread.
  const client = createClient(createConfig({ baseUrl, parseAs: 'json' }));

  const sendMark = async (
    send: typeof DecisionApiService.decisionMarkSeen | typeof DecisionApiService.decisionUnmarkSeen,
    path: SeenMarkOptions,
  ): Promise<SeenMarkAnswer> =>
    runRequest({
      // Without a body the client drops the media type, and the API then refuses the request.
      send: async (signal) => send({ client, path, body: {}, headers: WRITING_HEADERS, signal }),
      timeLimitMs,
      checkIsAnswer: checkIsNoContent,
      checkIsRefusal: checkIsSeenRefusal,
    });

  return {
    fetchQueue: async ({ timeZone, signal: callerSignal }) =>
      runRequest({
        send: async (signal) => QueueApiService.queueList({ client, query: { timeZone }, signal }),
        timeLimitMs,
        callerSignal,
        checkIsAnswer: checkIsQueue,
        checkIsRefusal: checkIsNever,
      }),
    fetchItem: async ({ signal: callerSignal, ...path }) =>
      runRequest({
        send: async (signal) => ItemApiService.itemFind({ client, path, signal }),
        timeLimitMs,
        callerSignal,
        checkIsAnswer: checkIsItem,
        checkIsRefusal: checkIsItemNotKnown,
      }),
    fetchRepositoryList: async ({ signal: callerSignal } = {}) =>
      runRequest({
        send: async (signal) => RepositoryApiService.repositoryList({ client, signal }),
        timeLimitMs,
        callerSignal,
        checkIsAnswer: checkIsRepositoryList,
        checkIsRefusal: checkIsNever,
      }),
    fetchConnection: async ({ signal: callerSignal } = {}) =>
      runRequest({
        send: async (signal) => ConnectionApiService.connectionCheck({ client, signal }),
        timeLimitMs,
        callerSignal,
        checkIsAnswer: checkIsConnection,
        checkIsRefusal: checkIsNever,
      }),
    addRepository: async ({ owner, name }) =>
      runRequest({
        send: async (signal) =>
          RepositoryApiService.repositoryAdd({
            client,
            body: { repository: `${owner}/${name}` },
            headers: WRITING_HEADERS,
            signal,
          }),
        timeLimitMs: decisionTimeLimitMs,
        checkIsAnswer: checkIsEntry,
        checkIsRefusal: checkIsRepositoryRefusal,
      }),
    removeRepository: async ({ owner, name }) =>
      runRequest({
        send: async (signal) =>
          RepositoryApiService.repositoryRemove({
            client,
            path: { owner, name },
            // Without a body the client drops the media type, and the API then refuses the request.
            body: {},
            headers: WRITING_HEADERS,
            signal,
          }),
        timeLimitMs,
        checkIsAnswer: checkIsNoContent,
        checkIsRefusal: checkIsRemovalRefusal,
      }),
    approveItem: async ({ headSha, ...path }) =>
      runRequest({
        send: async (signal) =>
          DecisionApiService.decisionApprove({
            client,
            path,
            body: { headSha },
            headers: WRITING_HEADERS,
            signal,
          }),
        timeLimitMs: decisionTimeLimitMs,
        checkIsAnswer: checkIsConfirmation,
        checkIsRefusal: checkIsApprovalRefusal,
      }),
    commentOnItem: async ({ body, resume, ...path }) =>
      runRequest({
        send: async (signal) =>
          DecisionApiService.decisionComment({
            client,
            path,
            body: { body, resume },
            headers: WRITING_HEADERS,
            signal,
          }),
        timeLimitMs: decisionTimeLimitMs,
        checkIsAnswer: checkIsPosted,
        checkIsRefusal: checkIsCommentRefusal,
      }),
    markSeen: async (options) => sendMark(DecisionApiService.decisionMarkSeen, options),
    unmarkSeen: async (options) => sendMark(DecisionApiService.decisionUnmarkSeen, options),
    createIssue: async ({ itemKey, title, body, ...path }) => {
      const answer = await runRequest({
        send: async (signal) =>
          DecisionApiService.issueCreate({
            client,
            path,
            body: { itemKey, title, body },
            headers: WRITING_HEADERS,
            signal,
          }),
        timeLimitMs: decisionTimeLimitMs,
        checkIsAnswer: checkIsCreated,
        checkIsRefusal: checkIsIssueRefusal,
      });

      return 'code' in answer ? answer : answer.issueNumber;
    },
  };
};
