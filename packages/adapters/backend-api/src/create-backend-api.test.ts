import type { RequestListener, Server } from 'node:http';
import type { AddressInfo } from 'node:net';

import { createServer } from 'node:http';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type {
  ApprovalRefusalDto,
  CommentRefusalDto,
  IssueRefusalDto,
  RepositoryRefusalDto,
  SeenRefusalDto,
} from '@docket/core/src/api-contract/types.gen';
import type { BackendApi } from '@docket/core/src/ports/backend-api';
import type { ApiProblem } from '@docket/core/src/primitives/api-problem/api-problem';
import {
  API_PROBLEM_KIND,
  ApiProblemError,
} from '@docket/core/src/primitives/api-problem/api-problem';

import { createBackendApi } from './create-backend-api';

const ANSWER = { repositoryList: [], waitingList: [], dayList: [] };
const TIME_ZONE = 'Europe/Kyiv';
const SHORT_LIMIT_MS = 50;
const OK = 200;
const NO_CONTENT = 204;
const NOT_FOUND = 404;
const INTERNAL_ERROR = 500;
const ISSUE_NUMBER = 12;

const NO_ANSWER: ApiProblem = { kind: API_PROBLEM_KIND.NoAnswer };
const NOT_READABLE: ApiProblem = { kind: API_PROBLEM_KIND.NotReadable };
const TIMEOUT = { problem: NO_ANSWER, cause: { name: 'TimeoutError' } };

const prepareErrorStatus = (status: number): ApiProblem => ({
  kind: API_PROBLEM_KIND.ErrorStatus,
  status,
});

const fetchError = async (promise: Promise<unknown>): Promise<unknown> => {
  try {
    await promise;

    return undefined;
  } catch (error) {
    return error;
  }
};

/** What the call rejects with, after a check of its class. */
const fetchProblem = async (promise: Promise<unknown>): Promise<ApiProblem> => {
  const error = await fetchError(promise);

  if (!(error instanceof ApiProblemError)) {
    throw new TypeError('The call did not reject with a problem of the API');
  }

  return error.problem;
};

/** An error status is the problem itself, and a success is an answer that cannot be read. */
const getExpectedProblem = (statusCode: number): ApiProblem =>
  statusCode === OK ? NOT_READABLE : prepareErrorStatus(statusCode);

let server: Server | undefined = undefined;

const startServer = async (listener: RequestListener): Promise<string> => {
  const started = createServer(listener);
  server = started;
  await new Promise<void>((resolve) => {
    started.listen({ port: 0, host: '127.0.0.1' }, resolve);
  });

  return `http://127.0.0.1:${(started.address() as AddressInfo).port}`;
};

const stopServer = async (): Promise<void> => {
  const running = server;
  server = undefined;

  if (running !== undefined) {
    await new Promise((resolve) => {
      running.close(resolve);
    });
  }
};

afterEach(stopServer);

describe('createBackendApi', () => {
  it('asks for the queue of the time zone and returns the answer', async () => {
    const urlList: (string | undefined)[] = [];
    const baseUrl = await startServer((request, response) => {
      urlList.push(request.url);
      response.setHeader('Content-Type', 'application/json');
      response.end(JSON.stringify(ANSWER));
    });

    const answer = await createBackendApi({ baseUrl }).fetchQueue({ timeZone: TIME_ZONE });

    expect(answer).toEqual(ANSWER);
    expect(urlList).toEqual(['/api/queue?timeZone=Europe%2FKyiv']);
  });

  it.each([{ statusCode: 400 }, { statusCode: 500 }, { statusCode: 502 }])(
    'rejects when the API answers $statusCode',
    async ({ statusCode }) => {
      const baseUrl = await startServer((_request, response) => {
        response.statusCode = statusCode;
        response.end();
      });

      expect(
        await fetchProblem(createBackendApi({ baseUrl }).fetchQueue({ timeZone: TIME_ZONE })),
      ).toEqual(prepareErrorStatus(statusCode));
    },
  );

  it('rejects when nothing answers', async () => {
    const baseUrl = await startServer(() => undefined);
    await stopServer();

    expect(
      await fetchProblem(createBackendApi({ baseUrl }).fetchQueue({ timeZone: TIME_ZONE })),
    ).toEqual(NO_ANSWER);
  });

  it.each<{ state: string; listener: RequestListener }>([
    { state: 'takes the request and never answers', listener: () => undefined },
    {
      state: 'never ends its answer',
      listener: (_request, response) => {
        response.setHeader('Content-Type', 'application/json');
        response.write('{');
      },
    },
  ])('rejects after the time limit when the API $state', async ({ listener }) => {
    const baseUrl = await startServer(listener);

    await expect(
      createBackendApi({ baseUrl, timeLimitMs: SHORT_LIMIT_MS }).fetchQueue({
        timeZone: TIME_ZONE,
        signal: new AbortController().signal,
      }),
    ).rejects.toMatchObject(TIMEOUT);
  });

  it('stops the request when the caller gives up', async () => {
    const baseUrl = await startServer(() => undefined);

    await expect(
      createBackendApi({ baseUrl }).fetchQueue({
        timeZone: TIME_ZONE,
        signal: AbortSignal.abort(),
      }),
    ).rejects.toMatchObject({ name: 'AbortError' });
  });
});

describe('fetchItem', () => {
  const ITEM = { owner: 'owner', repo: 'demo', number: '5' };
  const ITEM_ANSWER = { number: 5, state: 'MERGED' };
  const NOT_KNOWN = { code: 'ITEM_NOT_KNOWN', repository: null };

  const fetchFrom = async (statusCode: number, body: unknown) => {
    const urlList: (string | undefined)[] = [];
    const baseUrl = await startServer((request, response) => {
      urlList.push(request.url);
      response.writeHead(statusCode, { 'Content-Type': 'application/json' });
      response.end(JSON.stringify(body));
    });

    return { urlList, promise: createBackendApi({ baseUrl }).fetchItem(ITEM) };
  };

  it('asks for the item of the address and returns the answer', async () => {
    const { urlList, promise } = await fetchFrom(OK, ITEM_ANSWER);

    expect(await promise).toEqual(ITEM_ANSWER);
    expect(urlList).toEqual(['/api/items/owner/demo/5']);
  });

  it('returns the answer that the item is not known', async () => {
    const { promise } = await fetchFrom(NOT_FOUND, NOT_KNOWN);

    expect(await promise).toEqual(NOT_KNOWN);
  });

  it.each([
    { statusCode: 404, body: { statusCode: 404, message: 'Cannot GET' } },
    { statusCode: 404, body: null },
    { statusCode: 404, body: { code: 'ITEM_NOT_KNOWN' } },
    { statusCode: 500, body: { statusCode: 500 } },
  ])('rejects when the API answers $statusCode with $body', async ({ statusCode, body }) => {
    const { promise } = await fetchFrom(statusCode, body);

    expect(await fetchProblem(promise)).toEqual(prepareErrorStatus(statusCode));
  });

  it('rejects after the time limit', async () => {
    const baseUrl = await startServer(() => undefined);

    await expect(
      createBackendApi({ baseUrl, timeLimitMs: SHORT_LIMIT_MS }).fetchItem(ITEM),
    ).rejects.toMatchObject(TIMEOUT);
  });
});

describe('fetchRepositoryList', () => {
  const LIST = {
    isRecorded: false,
    repositoryList: [{ owner: 'owner', name: 'demo', readAt: null, failure: null }],
  };

  it('asks for the list of repositories and returns the answer', async () => {
    const requestList: string[] = [];
    const baseUrl = await startServer((request, response) => {
      requestList.push(`${request.method} ${request.url}`);
      response.setHeader('Content-Type', 'application/json');
      response.end(JSON.stringify(LIST));
    });

    expect(await createBackendApi({ baseUrl }).fetchRepositoryList()).toEqual(LIST);
    expect(requestList).toEqual(['GET /api/repositories']);
  });

  it('rejects when the API answers with an error', async () => {
    const baseUrl = await startServer((_request, response) => {
      response.writeHead(INTERNAL_ERROR, { 'Content-Type': 'application/json' });
      response.end('{"statusCode":500}');
    });

    expect(await fetchProblem(createBackendApi({ baseUrl }).fetchRepositoryList())).toEqual(
      prepareErrorStatus(INTERNAL_ERROR),
    );
  });

  it('rejects after the time limit', async () => {
    const baseUrl = await startServer(() => undefined);

    await expect(
      createBackendApi({ baseUrl, timeLimitMs: SHORT_LIMIT_MS }).fetchRepositoryList({
        signal: new AbortController().signal,
      }),
    ).rejects.toMatchObject(TIMEOUT);
  });

  it('stops the request when the caller gives up', async () => {
    const baseUrl = await startServer(() => undefined);

    await expect(
      createBackendApi({ baseUrl }).fetchRepositoryList({ signal: AbortSignal.abort() }),
    ).rejects.toMatchObject({ name: 'AbortError' });
  });
});

const HEAD_SHA = '0bf46d3116ff4eeddbb121e3c4e491e8f0200156';
const REQUEST = { owner: 'owner', repo: 'demo', number: '5', headSha: HEAD_SHA };

const prepareRefusal = (refusal: Partial<ApprovalRefusalDto>): ApprovalRefusalDto => ({
  code: 'GITHUB_FAILED',
  headSha: null,
  labelState: 'NOT_SET',
  gitHubFailureCode: null,
  ...refusal,
});

const startDecisionServer = async (statusCode: number, answer: string) => {
  const requestList: unknown[] = [];
  const baseUrl = await startServer((request, response) => {
    const { method, url, headers } = request;
    let body = '';
    request.on('data', (chunk) => {
      body += String(chunk);
    });
    request.on('end', () => {
      requestList.push({
        method,
        url,
        contentType: headers['content-type'],
        mark: headers['x-docket-request'],
        body: JSON.parse(body),
      });
      response.writeHead(statusCode, { 'Content-Type': 'application/json' });
      response.end(answer);
    });
  });

  return { requestList, baseUrl, backendApi: createBackendApi({ baseUrl }) };
};

const approveAt = async (statusCode: number, answer: string) => {
  const { requestList, backendApi } = await startDecisionServer(statusCode, answer);

  return { requestList, promise: backendApi.approveItem(REQUEST) };
};

describe('approveItem', () => {
  it('sends the full SHA once and returns the confirmation', async () => {
    const { requestList, promise } = await approveAt(OK, JSON.stringify({ headSha: HEAD_SHA }));

    expect(await promise).toEqual({ headSha: HEAD_SHA });
    expect(requestList).toEqual([
      {
        method: 'POST',
        url: '/api/items/owner/demo/5/approvals',
        contentType: 'application/json',
        mark: '1',
        body: { headSha: HEAD_SHA },
      },
    ]);
  });

  it.each<{ statusCode: number; refusal: ApprovalRefusalDto }>([
    {
      statusCode: 404,
      refusal: prepareRefusal({ code: 'ITEM_NOT_KNOWN', labelState: 'NOT_KNOWN' }),
    },
    { statusCode: 409, refusal: prepareRefusal({ code: 'HEAD_MOVED', headSha: 'abc' }) },
    { statusCode: 409, refusal: prepareRefusal({ code: 'CLOSED' }) },
    { statusCode: 409, refusal: prepareRefusal({ code: 'NOT_REVIEWED' }) },
    { statusCode: 409, refusal: prepareRefusal({ code: 'NOTHING_TO_APPROVE' }) },
    { statusCode: 409, refusal: prepareRefusal({ code: 'APPROVAL_NOT_VALID' }) },
    { statusCode: 502, refusal: prepareRefusal({ gitHubFailureCode: 'TOKEN_REFUSED' }) },
  ])('returns the refusal $refusal.code', async ({ statusCode, refusal }) => {
    const { promise } = await approveAt(statusCode, JSON.stringify(refusal));

    expect(await promise).toEqual(refusal);
  });

  it.each([
    { statusCode: 400, answer: '{"statusCode":400}' },
    { statusCode: 403, answer: '{"statusCode":403}' },
    { statusCode: 500, answer: '{"statusCode":500}' },
    { statusCode: 409, answer: '{"code":"SOMETHING_ELSE","labelState":"SET"}' },
    { statusCode: 409, answer: '{"code":"CLOSED"}' },
    { statusCode: 200, answer: '{}' },
  ])('rejects for $statusCode with $answer', async ({ statusCode, answer }) => {
    const { promise } = await approveAt(statusCode, answer);

    expect(await fetchProblem(promise)).toEqual(getExpectedProblem(statusCode));
  });

  it('rejects when the connection breaks', async () => {
    const baseUrl = await startServer((request) => {
      request.socket.destroy();
    });

    expect(await fetchProblem(createBackendApi({ baseUrl }).approveItem(REQUEST))).toEqual(
      NO_ANSWER,
    );
  });
});

const TEXT = '  Yes,\r\n\n@owner: `a` <b>\u200B\n';
const COMMENT = { owner: 'owner', repo: 'demo', number: '6', body: TEXT, resume: true };

const prepareCommentRefusal = (refusal: Partial<CommentRefusalDto>): CommentRefusalDto => ({
  code: 'GITHUB_FAILED',
  commentState: 'NOT_POSTED',
  labelState: 'SET',
  gitHubFailureCode: null,
  ...refusal,
});

const commentAt = async (
  statusCode: number,
  answer: string,
  request: Partial<typeof COMMENT | { body: null }> = {},
) => {
  const { requestList, backendApi } = await startDecisionServer(statusCode, answer);

  return { requestList, promise: backendApi.commentOnItem({ ...COMMENT, ...request }) };
};

describe('commentOnItem', () => {
  it.each([
    { name: 'the text unchanged', body: TEXT },
    { name: 'no text', body: null },
  ])('sends $name once and returns the success', async ({ body }) => {
    const { requestList, promise } = await commentAt(OK, '{"isResumed":true}', { body });

    expect(await promise).toEqual({ isResumed: true });
    expect(requestList).toEqual([
      {
        method: 'POST',
        url: '/api/items/owner/demo/6/comments',
        contentType: 'application/json',
        mark: '1',
        body: { body, resume: true },
      },
    ]);
  });

  it.each<{ statusCode: number; refusal: CommentRefusalDto }>([
    {
      statusCode: 404,
      refusal: prepareCommentRefusal({ code: 'ITEM_NOT_KNOWN', labelState: 'NOT_KNOWN' }),
    },
    { statusCode: 409, refusal: prepareCommentRefusal({ code: 'CLOSED', labelState: 'NOT_SET' }) },
    { statusCode: 409, refusal: prepareCommentRefusal({ code: 'NOT_AN_ISSUE' }) },
    { statusCode: 409, refusal: prepareCommentRefusal({ code: 'NOT_ANSWERED' }) },
    {
      statusCode: 409,
      refusal: prepareCommentRefusal({ code: 'COMMENT_NOT_VALID', commentState: 'POSTED' }),
    },
    {
      statusCode: 502,
      refusal: prepareCommentRefusal({
        commentState: 'NOT_KNOWN',
        gitHubFailureCode: 'GITHUB_NOT_ANSWERING',
      }),
    },
  ])('returns the refusal $refusal.code', async ({ statusCode, refusal }) => {
    const { promise } = await commentAt(statusCode, JSON.stringify(refusal));

    expect(await promise).toEqual(refusal);
  });

  it.each([
    { statusCode: 400, answer: '{"statusCode":400}' },
    { statusCode: 413, answer: '{"statusCode":413}' },
    { statusCode: 500, answer: '{"statusCode":500}' },
    { statusCode: 409, answer: '{"code":"HEAD_MOVED","commentState":"POSTED","labelState":"SET"}' },
    { statusCode: 409, answer: '{"code":"CLOSED","labelState":"SET"}' },
    { statusCode: 409, answer: '{"code":"CLOSED","commentState":"POSTED"}' },
    { statusCode: 200, answer: '{}' },
  ])('rejects for $statusCode with $answer', async ({ statusCode, answer }) => {
    const { promise } = await commentAt(statusCode, answer);

    expect(await fetchProblem(promise)).toEqual(getExpectedProblem(statusCode));
  });
});

describe.each([
  { method: 'PUT', name: 'markSeen' },
  { method: 'DELETE', name: 'unmarkSeen' },
] as const)('$name', ({ method, name }) => {
  const MARK = { owner: 'owner', repo: 'demo', number: '5', itemKey: 'row' };

  const markAt = async (statusCode: number, answer: string) => {
    const { requestList, backendApi } = await startDecisionServer(statusCode, answer);

    return { requestList, promise: backendApi[name](MARK) };
  };

  // Without a body the client drops the media type, and the API then refuses the request.
  it('sends one request with an empty object, and 204 is a success', async () => {
    const { requestList, promise } = await markAt(NO_CONTENT, '');

    expect(await promise).toBeUndefined();
    expect(requestList).toEqual([
      {
        method,
        url: '/api/items/owner/demo/5/seen/row',
        contentType: 'application/json',
        mark: '1',
        body: {},
      },
    ]);
  });

  it.each<{ code: SeenRefusalDto['code']; statusCode: number }>([
    { code: 'ITEM_NOT_KNOWN', statusCode: 404 },
    { code: 'NOT_MERGED', statusCode: 409 },
    { code: 'NOT_A_ROW', statusCode: 409 },
    { code: 'KEY_NOT_KNOWN', statusCode: 404 },
    { code: 'HAS_QUESTIONS', statusCode: 409 },
  ])('returns the refusal $code', async ({ code, statusCode }) => {
    const { promise } = await markAt(statusCode, JSON.stringify({ code }));

    expect(await promise).toEqual({ code });
  });

  it.each([
    { statusCode: 500, answer: '{"message":"Internal server error"}' },
    { statusCode: 502, answer: '<html>' },
    { statusCode: 409, answer: '{"code":"SOMETHING_ELSE"}' },
    { statusCode: 200, answer: '{}' },
  ])('rejects for $statusCode with $answer', async ({ statusCode, answer }) => {
    const { promise } = await markAt(statusCode, answer);

    expect(await fetchProblem(promise)).toEqual(getExpectedProblem(statusCode));
  });

  it('rejects when nothing answers within the time limit', async () => {
    const baseUrl = await startServer(() => undefined);

    await expect(
      createBackendApi({ baseUrl, timeLimitMs: SHORT_LIMIT_MS })[name](MARK),
    ).rejects.toMatchObject(TIMEOUT);
  });
});

const ISSUE = {
  owner: 'owner',
  repo: 'demo',
  number: '5',
  itemKey: 'row',
  title: ' Fix "it" ',
  body: TEXT,
};

const prepareIssueRefusal = (refusal: Partial<IssueRefusalDto>): IssueRefusalDto => ({
  code: 'GITHUB_FAILED',
  issueState: 'NOT_CREATED',
  issueNumber: null,
  gitHubFailureCode: null,
  ...refusal,
});

const createIssueAt = async (statusCode: number, answer: string) => {
  const { requestList, backendApi } = await startDecisionServer(statusCode, answer);

  return { requestList, promise: backendApi.createIssue(ISSUE) };
};

describe('createIssue', () => {
  it('sends the title and the text unchanged once and returns the number', async () => {
    const { requestList, promise } = await createIssueAt(OK, '{"issueNumber":12}');

    expect(await promise).toBe(ISSUE_NUMBER);
    expect(requestList).toEqual([
      {
        method: 'POST',
        url: '/api/items/owner/demo/5/issues',
        contentType: 'application/json',
        mark: '1',
        body: { itemKey: 'row', title: ' Fix "it" ', body: TEXT },
      },
    ]);
  });

  it.each<{ statusCode: number; refusal: IssueRefusalDto }>([
    { statusCode: 404, refusal: prepareIssueRefusal({ code: 'ITEM_NOT_KNOWN' }) },
    { statusCode: 404, refusal: prepareIssueRefusal({ code: 'KEY_NOT_KNOWN' }) },
    { statusCode: 409, refusal: prepareIssueRefusal({ code: 'NOT_MERGED' }) },
    { statusCode: 409, refusal: prepareIssueRefusal({ code: 'NOT_A_ROW' }) },
    { statusCode: 409, refusal: prepareIssueRefusal({ code: 'HAS_QUESTIONS' }) },
    {
      statusCode: 409,
      refusal: prepareIssueRefusal({ code: 'ISSUE_EXISTS', issueNumber: ISSUE_NUMBER }),
    },
    {
      statusCode: 500,
      refusal: prepareIssueRefusal({
        code: 'NOT_STORED',
        issueState: 'CREATED',
        issueNumber: ISSUE_NUMBER,
      }),
    },
    {
      statusCode: 502,
      refusal: prepareIssueRefusal({
        issueState: 'NOT_KNOWN',
        gitHubFailureCode: 'GITHUB_NOT_ANSWERING',
      }),
    },
  ])('returns the refusal $refusal.code', async ({ statusCode, refusal }) => {
    const { promise } = await createIssueAt(statusCode, JSON.stringify(refusal));

    expect(await promise).toEqual(refusal);
  });

  it.each([
    { statusCode: 400, answer: '{"statusCode":400}' },
    { statusCode: 500, answer: '{"statusCode":500}' },
    { statusCode: 409, answer: '{"code":"CLOSED","issueState":"NOT_CREATED"}' },
    { statusCode: 409, answer: '{"code":"ISSUE_EXISTS"}' },
    { statusCode: 409, answer: '{"code":"ISSUE_EXISTS","issueState":"SOMETHING_ELSE"}' },
    { statusCode: 200, answer: '{}' },
    { statusCode: 200, answer: '{"issueNumber":"12"}' },
  ])('rejects for $statusCode with $answer', async ({ statusCode, answer }) => {
    const { promise } = await createIssueAt(statusCode, answer);

    expect(await fetchProblem(promise)).toEqual(getExpectedProblem(statusCode));
  });
});

const REPOSITORY = { owner: 'owner', name: 'demo' };
const ENTRY = { ...REPOSITORY, readAt: '2026-12-24T13:00:00Z', failure: null };

const prepareRepositoryRefusal = (
  refusal: Partial<RepositoryRefusalDto>,
): RepositoryRefusalDto => ({
  code: 'GITHUB_FAILED',
  repository: null,
  gitHubFailureCode: null,
  ...refusal,
});

const addAt = async (statusCode: number, answer: string) => {
  const { requestList, backendApi } = await startDecisionServer(statusCode, answer);

  return { requestList, promise: backendApi.addRepository(REPOSITORY) };
};

const removeAt = async (statusCode: number, answer: string) => {
  const { requestList, backendApi } = await startDecisionServer(statusCode, answer);

  return { requestList, promise: backendApi.removeRepository(REPOSITORY) };
};

describe('addRepository', () => {
  it('sends the name once and returns the entry', async () => {
    const { requestList, promise } = await addAt(OK, JSON.stringify(ENTRY));

    expect(await promise).toEqual(ENTRY);
    expect(requestList).toEqual([
      {
        method: 'POST',
        url: '/api/repositories',
        contentType: 'application/json',
        mark: '1',
        body: { repository: 'owner/demo' },
      },
    ]);
  });

  it.each<{ statusCode: number; refusal: RepositoryRefusalDto }>([
    { statusCode: 409, refusal: prepareRepositoryRefusal({ code: 'RECORDED_DATA' }) },
    {
      statusCode: 409,
      refusal: prepareRepositoryRefusal({ code: 'ALREADY_LISTED', repository: REPOSITORY }),
    },
    {
      statusCode: 502,
      refusal: prepareRepositoryRefusal({ gitHubFailureCode: 'CONFIG_NOT_READABLE' }),
    },
  ])('returns the refusal $refusal.code', async ({ statusCode, refusal }) => {
    const { promise } = await addAt(statusCode, JSON.stringify(refusal));

    expect(await promise).toEqual(refusal);
  });

  it.each([
    { statusCode: 400, answer: '{"statusCode":400}' },
    { statusCode: 403, answer: '{"statusCode":403}' },
    { statusCode: 500, answer: '{"statusCode":500}' },
    { statusCode: 502, answer: '<html>' },
    {
      statusCode: 409,
      answer: '{"code":"SOMETHING_ELSE","repository":null,"gitHubFailureCode":null}',
    },
    {
      statusCode: 502,
      answer: '{"code":"GITHUB_FAILED","repository":null,"gitHubFailureCode":"SOMETHING_ELSE"}',
    },
    {
      statusCode: 409,
      answer: '{"code":"ALREADY_LISTED","repository":{"owner":"owner"},"gitHubFailureCode":null}',
    },
    { statusCode: 200, answer: '{}' },
    { statusCode: 200, answer: '{"owner":"owner","name":"demo"}' },
    { statusCode: 200, answer: '{"owner":"owner","readAt":null,"failure":null}' },
  ])('rejects for $statusCode with $answer', async ({ statusCode, answer }) => {
    const { promise } = await addAt(statusCode, answer);

    expect(await fetchProblem(promise)).toEqual(getExpectedProblem(statusCode));
  });
});

describe('removeRepository', () => {
  // Without a body the client drops the media type, and the API then refuses the request.
  it('sends one request with an empty object, and 204 is a success', async () => {
    const { requestList, promise } = await removeAt(NO_CONTENT, '');

    expect(await promise).toBeUndefined();
    expect(requestList).toEqual([
      {
        method: 'DELETE',
        url: '/api/repositories/owner/demo',
        contentType: 'application/json',
        mark: '1',
        body: {},
      },
    ]);
  });

  it('returns a refusal', async () => {
    const CONFLICT = 409;
    const refusal = prepareRepositoryRefusal({ code: 'RECORDED_DATA' });
    const { promise } = await removeAt(CONFLICT, JSON.stringify(refusal));

    expect(await promise).toEqual(refusal);
  });

  it.each([
    { statusCode: 403, answer: '{"statusCode":403}' },
    { statusCode: 500, answer: '{"statusCode":500}' },
    { statusCode: 409, answer: '{"code":"SOMETHING_ELSE"}' },
    {
      statusCode: 409,
      answer: JSON.stringify(prepareRepositoryRefusal({ code: 'GITHUB_FAILED' })),
    },
    {
      statusCode: 409,
      answer: JSON.stringify(prepareRepositoryRefusal({ code: 'ALREADY_LISTED' })),
    },
    { statusCode: 200, answer: '{}' },
  ])('rejects for $statusCode with $answer', async ({ statusCode, answer }) => {
    const { promise } = await removeAt(statusCode, answer);

    expect(await fetchProblem(promise)).toEqual(getExpectedProblem(statusCode));
  });

  it('rejects when nothing answers within the time limit of a mark', async () => {
    const baseUrl = await startServer(() => undefined);

    await expect(
      createBackendApi({ baseUrl, timeLimitMs: SHORT_LIMIT_MS }).removeRepository(REPOSITORY),
    ).rejects.toMatchObject(TIMEOUT);
  });
});

describe('fetchConnection', () => {
  it('asks for the connection and returns the answer', async () => {
    const answer = { isRecorded: false, login: 'owner', failureCode: null, repositoryList: [] };
    const requestList: string[] = [];
    const baseUrl = await startServer((request, response) => {
      requestList.push(`${request.method} ${request.url}`);
      response.setHeader('Content-Type', 'application/json');
      response.end(JSON.stringify(answer));
    });

    expect(await createBackendApi({ baseUrl }).fetchConnection()).toEqual(answer);
    expect(requestList).toEqual(['GET /api/connection']);
  });

  it('rejects when the API answers with an error', async () => {
    const baseUrl = await startServer((_request, response) => {
      response.statusCode = INTERNAL_ERROR;
      response.end('{}');
    });

    expect(await fetchProblem(createBackendApi({ baseUrl }).fetchConnection())).toEqual(
      prepareErrorStatus(INTERNAL_ERROR),
    );
  });

  it('rejects after the time limit, and at once when the caller gives up', async () => {
    const baseUrl = await startServer(() => undefined);

    await expect(
      createBackendApi({ baseUrl, timeLimitMs: SHORT_LIMIT_MS }).fetchConnection(),
    ).rejects.toMatchObject(TIMEOUT);
    await expect(
      createBackendApi({ baseUrl }).fetchConnection({ signal: AbortSignal.abort() }),
    ).rejects.toMatchObject({ name: 'AbortError' });
  });
});

const decideFourTimes = async (backendApi: BackendApi): Promise<void> => {
  await backendApi.approveItem(REQUEST);
  await backendApi.commentOnItem(COMMENT);
  await backendApi.createIssue(ISSUE);
  await backendApi.addRepository(REPOSITORY);
};

const readFourTimes = async (backendApi: BackendApi): Promise<void> => {
  await backendApi.fetchItem(REQUEST);
  await backendApi.fetchQueue({ timeZone: TIME_ZONE });
  await backendApi.fetchRepositoryList();
  await backendApi.fetchConnection();
};

/** The answer of the test is none for them. */
const changeTwice = async (backendApi: BackendApi): Promise<void> => {
  await backendApi.markSeen({ ...REQUEST, itemKey: 'row' }).catch(() => undefined);
  await backendApi.removeRepository(REPOSITORY).catch(() => undefined);
};

describe('the time limit of a decision', () => {
  const DEFAULT_LIMIT_MS = 10_000;
  const DECISION_LIMIT_MS = 60_000;

  it('has a limit of its own', async () => {
    const baseUrl = await startServer(() => undefined);
    const backendApi = createBackendApi({ baseUrl, decisionTimeLimitMs: SHORT_LIMIT_MS });

    await expect(backendApi.approveItem(REQUEST)).rejects.toMatchObject(TIMEOUT);
    await expect(backendApi.commentOnItem(COMMENT)).rejects.toMatchObject(TIMEOUT);
    await expect(backendApi.createIssue(ISSUE)).rejects.toMatchObject(TIMEOUT);
    await expect(backendApi.addRepository(REPOSITORY)).rejects.toMatchObject(TIMEOUT);
  });

  it('waits 60 seconds, and every other request 10', async () => {
    const setLimit = vi.spyOn(AbortSignal, 'timeout');
    const baseUrl = await startServer((_request, response) => {
      response.writeHead(OK, { 'Content-Type': 'application/json' });
      response.end(
        JSON.stringify({
          ...ENTRY,
          ...ANSWER,
          state: 'MERGED',
          isRecorded: false,
          headSha: HEAD_SHA,
          isResumed: false,
          issueNumber: ISSUE_NUMBER,
        }),
      );
    });
    const backendApi = createBackendApi({ baseUrl });
    await decideFourTimes(backendApi);
    await readFourTimes(backendApi);
    await changeTwice(backendApi);

    expect(setLimit.mock.calls).toEqual([
      [DECISION_LIMIT_MS],
      [DECISION_LIMIT_MS],
      [DECISION_LIMIT_MS],
      [DECISION_LIMIT_MS],
      [DEFAULT_LIMIT_MS],
      [DEFAULT_LIMIT_MS],
      [DEFAULT_LIMIT_MS],
      [DEFAULT_LIMIT_MS],
      [DEFAULT_LIMIT_MS],
      [DEFAULT_LIMIT_MS],
    ]);
    setLimit.mockRestore();
  });
});

const CALL_LIST: { name: string; send: (backendApi: BackendApi) => Promise<unknown> }[] = [
  { name: 'fetchQueue', send: async (api) => api.fetchQueue({ timeZone: TIME_ZONE }) },
  { name: 'fetchItem', send: async (api) => api.fetchItem(REQUEST) },
  { name: 'fetchRepositoryList', send: async (api) => api.fetchRepositoryList() },
  { name: 'fetchConnection', send: async (api) => api.fetchConnection() },
  { name: 'addRepository', send: async (api) => api.addRepository(REPOSITORY) },
  { name: 'removeRepository', send: async (api) => api.removeRepository(REPOSITORY) },
  { name: 'approveItem', send: async (api) => api.approveItem(REQUEST) },
  { name: 'commentOnItem', send: async (api) => api.commentOnItem(COMMENT) },
  { name: 'markSeen', send: async (api) => api.markSeen({ ...REQUEST, itemKey: 'row' }) },
  { name: 'unmarkSeen', send: async (api) => api.unmarkSeen({ ...REQUEST, itemKey: 'row' }) },
  { name: 'createIssue', send: async (api) => api.createIssue(ISSUE) },
];

const ERROR_STATUS_LIST = [
  { statusCode: 400 },
  { statusCode: 403 },
  { statusCode: 404 },
  { statusCode: 500 },
  { statusCode: 502 },
];
const JSON_TYPE = 'application/json';
const HTML_TYPE = 'text/html; charset=utf-8';

describe.each(CALL_LIST)('a failure of $name', ({ send }) => {
  const fetchProblemFrom = async (
    listener: RequestListener,
    timeLimitMs?: number,
  ): Promise<ApiProblem> => {
    const baseUrl = await startServer(listener);
    const limits =
      timeLimitMs === undefined ? {} : { timeLimitMs, decisionTimeLimitMs: timeLimitMs };

    return fetchProblem(send(createBackendApi({ baseUrl, ...limits })));
  };

  it('is no answer when the API cannot be reached', async () => {
    const baseUrl = await startServer(() => undefined);
    await stopServer();

    const promise = send(createBackendApi({ baseUrl }));

    expect(await fetchProblem(promise)).toEqual(NO_ANSWER);
  });

  it('is no answer when the API takes the request and never answers', async () => {
    expect(await fetchProblemFrom(() => undefined, SHORT_LIMIT_MS)).toEqual(NO_ANSWER);
  });

  it.each([{ statusCode: OK }, { statusCode: INTERNAL_ERROR }])(
    'is no answer when the answer $statusCode never ends, and when the connection breaks in it',
    async ({ statusCode }) => {
      const startAnswer: RequestListener = (_request, response) => {
        response.writeHead(statusCode, { 'Content-Type': JSON_TYPE });
        response.write('{');
      };

      expect(await fetchProblemFrom(startAnswer, SHORT_LIMIT_MS)).toEqual(NO_ANSWER);
      await stopServer();
      expect(
        await fetchProblemFrom((request, response) => {
          response.writeHead(statusCode, { 'Content-Type': JSON_TYPE });
          response.write('{', () => {
            request.socket.destroy();
          });
        }),
      ).toEqual(NO_ANSWER);
    },
  );

  it.each(
    ERROR_STATUS_LIST.flatMap(({ statusCode }) => [
      { statusCode, contentType: JSON_TYPE, body: '' },
      { statusCode, contentType: HTML_TYPE, body: '<html></html>' },
      { statusCode, contentType: JSON_TYPE, body: '{"message":"Failed"}' },
      { statusCode, contentType: JSON_TYPE, body: '{"code":"SOMETHING_ELSE"}' },
    ]),
  )('is the status $statusCode with "$body"', async ({ statusCode, contentType, body }) => {
    expect(
      await fetchProblemFrom((_request, response) => {
        response.writeHead(statusCode, { 'Content-Type': contentType });
        response.end(body);
      }),
    ).toEqual(prepareErrorStatus(statusCode));
  });

  it.each([
    { headers: { 'Content-Type': JSON_TYPE }, body: '{"repositoryList":' },
    { headers: { 'Content-Type': JSON_TYPE }, body: '' },
    { headers: { 'Content-Type': JSON_TYPE }, body: '{}' },
    { headers: { 'Content-Type': JSON_TYPE }, body: 'null' },
    { headers: { 'Content-Type': JSON_TYPE }, body: '[]' },
    { headers: { 'Content-Type': HTML_TYPE }, body: '<html></html>' },
    { headers: {}, body: '<html></html>' },
  ])('is an answer that cannot be read for 200 with "$body"', async ({ headers, body }) => {
    expect(
      await fetchProblemFrom((_request, response) => {
        response.writeHead(OK, headers);
        response.end(body);
      }),
    ).toEqual(NOT_READABLE);
  });

  it('holds nothing of an answer with an error', async () => {
    const SECRET_LIST = ['relation does not exist', 'http://127.0.0.1:5442', 'at Repository.find'];
    const baseUrl = await startServer((_request, response) => {
      response.writeHead(INTERNAL_ERROR, { 'Content-Type': JSON_TYPE });
      response.end(JSON.stringify({ message: SECRET_LIST.join(' '), stack: SECRET_LIST }));
    });
    const error = await fetchError(send(createBackendApi({ baseUrl })));

    expect(error).toBeInstanceOf(ApiProblemError);
    expect(error).not.toHaveProperty('cause');
    expect(error).toHaveProperty('message', API_PROBLEM_KIND.ErrorStatus);
    [...SECRET_LIST, baseUrl].forEach((secret) => {
      expect(JSON.stringify(error) + String(error)).not.toContain(secret);
    });
  });
});

describe('a read whose answer lacks a part', () => {
  it.each<{
    name: 'fetchConnection' | 'fetchItem' | 'fetchQueue' | 'fetchRepositoryList';
    answer: unknown;
  }>([
    { name: 'fetchQueue', answer: { repositoryList: [], waitingList: [] } },
    { name: 'fetchQueue', answer: { ...ANSWER, dayList: {} } },
    { name: 'fetchItem', answer: { number: 5 } },
    { name: 'fetchRepositoryList', answer: { repositoryList: [] } },
    { name: 'fetchRepositoryList', answer: { isRecorded: false } },
    { name: 'fetchConnection', answer: { isRecorded: false, login: 'owner' } },
  ])('cannot be read: $name with $answer', async ({ name, answer }) => {
    const baseUrl = await startServer((_request, response) => {
      response.writeHead(OK, { 'Content-Type': JSON_TYPE });
      response.end(JSON.stringify(answer));
    });
    const promise = createBackendApi({ baseUrl })[name]({ ...REQUEST, timeZone: TIME_ZONE });

    expect(await fetchProblem(promise)).toEqual(NOT_READABLE);
  });
});
