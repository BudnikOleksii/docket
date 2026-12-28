import { beforeEach, describe, expect, it } from 'vitest';

import type { AnswerTarget } from './answer-target';

import {
  prepareCommentWrite,
  RESUMPTION,
  useAnswerableGitHub,
  useLocalGitHub,
} from '../../../test/helpers/local-github';
import { createAnswerOctokit } from './create-octokit';
import { GitHubClient } from './github-client';

const TOKEN = 'github_pat_known';
const TEXT = '  Accept both.\r\n\r\n**Go on.** ';
const TARGET: AnswerTarget = {
  owner: 'owner',
  name: 'demo',
  number: 6,
  body: TEXT,
  labelName: 'needs human',
};
const ISSUE_PATH = '/repos/owner/demo/issues/6';
const COMMENT_PATH = `${ISSUE_PATH}/comments`;
const LABEL_PATH = `${ISSUE_PATH}/labels/needs%20human`;

const createClient = (baseUrl: string, target: Partial<AnswerTarget> = {}) =>
  new GitHubClient({ token: TOKEN, baseUrl, requestTimeoutMs: 500 }).createAnswerClient({
    ...TARGET,
    ...target,
  });

interface WriteRequest {
  method: string;
  url: string;
  baseUrl?: string;
  request?: { redirect: 'follow' };
  [parameter: string]: unknown;
}

const getError = async (promise: Promise<unknown>): Promise<unknown> =>
  promise.then(
    () => undefined,
    (error: unknown) => error,
  );

describe('AnswerClient', () => {
  const github = useAnswerableGitHub();

  beforeEach(() => {
    github.repositoryByName.set('owner/demo', {
      pullList: [],
      issueList: [
        {
          number: 6,
          updatedAt: '2026-12-24T11:00:00Z',
          labelNameList: ['ready', 'needs human'],
        },
      ],
    });
  });

  it('posts exactly the text and removes the label, and nothing else', async () => {
    const client = createClient(github.baseUrl);

    expect(await client.postComment()).toMatchObject({ user: { login: 'owner' }, body: TEXT });
    expect(await client.removeLabel()).toEqual(['ready']);
    expect(github.writeList).toEqual([prepareCommentWrite(TEXT), RESUMPTION]);
    expect(github.requestList[0]?.headers.authorization).toBe(`token ${TOKEN}`);
  });

  it.each([
    { status: 401, code: 'TOKEN_REFUSED' },
    { status: 403, code: 'ACCESS_DENIED' },
    { status: 404, code: 'ACCESS_DENIED' },
    { status: 422, code: 'ANSWER_NOT_READABLE' },
    { status: 429, code: 'LIMIT_REACHED' },
    { status: 502, code: 'GITHUB_NOT_ANSWERING' },
    { status: 200, code: 'ANSWER_NOT_READABLE' },
    { status: 201, code: 'ANSWER_NOT_READABLE' },
    { status: 304, code: 'ANSWER_NOT_READABLE' },
  ])('turns the status $status of the comment into $code', async ({ status, code }) => {
    github.intercept = ({ headers }) => ({ status, body: { message: headers.authorization } });
    const error = await getError(createClient(github.baseUrl).postComment());

    expect(error).toMatchObject({ code, status, message: code });
    expect(JSON.stringify(error)).not.toContain(TOKEN);
    expect(github.requestList).toHaveLength(1);
  });

  it('keeps the status 404 of the removal apart: the label is not there', async () => {
    const client = createClient(github.baseUrl);
    await client.removeLabel();

    expect(await getError(client.removeLabel())).toMatchObject({ status: 404 });
  });

  it('gives up after the time limit', async () => {
    github.intercept = () => ({ delayMs: 1000, body: [] });

    expect(await getError(createClient(github.baseUrl).postComment())).toMatchObject({
      code: 'GITHUB_NOT_ANSWERING',
      status: undefined,
    });
  });

  it.each([{ status: 301 }, { status: 302 }, { status: 307 }, { status: 308 }])(
    'does not follow a redirect with the status $status',
    async ({ status }) => {
      github.intercept = () => ({
        status,
        headers: { location: `${github.baseUrl}/elsewhere` },
        body: [],
      });

      expect(await getError(createClient(github.baseUrl).postComment())).toMatchObject({
        code: 'ANSWER_NOT_READABLE',
        status,
      });
      expect(github.pathList).toEqual([COMMENT_PATH]);
    },
  );

  it.each(['', '.', '..', '\uD800'])('refuses the label name %j', (labelName) => {
    expect(() => createClient(github.baseUrl, { labelName })).toThrow('CONFIG_NOT_READABLE');
  });
});

describe('the octokit of an answer', () => {
  const github = useLocalGitHub();
  const start = (target: Partial<AnswerTarget> = {}) =>
    createAnswerOctokit({
      token: TOKEN,
      baseUrl: github.baseUrl,
      target: { ...TARGET, ...target },
    });
  const comment = { method: 'POST', url: COMMENT_PATH, body: TEXT } as const;
  const removal = { method: 'DELETE', url: LABEL_PATH } as const;

  it.each<{ name: string; request: WriteRequest }>([
    { name: 'another text', request: { ...comment, body: TEXT.trim() } },
    { name: 'no text', request: { method: 'POST', url: COMMENT_PATH } },
    { name: 'more in the body', request: { ...comment, state: 'closed' } },
    {
      name: 'another number',
      request: { ...comment, url: '/repos/owner/demo/issues/7/comments' },
    },
    {
      name: 'a longer number',
      request: { ...comment, url: '/repos/owner/demo/issues/66/comments' },
    },
    {
      name: 'another repository',
      request: { ...comment, url: '/repos/owner/other/issues/6/comments' },
    },
    { name: 'a query', request: { ...comment, url: `${COMMENT_PATH}?x=1` } },
    {
      name: 'the change of a comment',
      request: { ...comment, method: 'PATCH', url: '/repos/owner/demo/issues/comments/1' },
    },
    {
      name: 'the removal of a comment',
      request: { method: 'DELETE', url: '/repos/owner/demo/issues/comments/1' },
    },
    { name: 'the change of the issue', request: { ...comment, method: 'PATCH', url: ISSUE_PATH } },
    {
      name: 'the removal of another label',
      request: { ...removal, url: `${ISSUE_PATH}/labels/ready` },
    },
    {
      name: 'the removal of all labels',
      request: { ...removal, url: `${ISSUE_PATH}/labels` },
    },
    { name: 'a removal with a body', request: { ...removal, labels: ['needs human'] } },
    {
      name: 'the addition of a label',
      request: { method: 'POST', url: `${ISSUE_PATH}/labels`, labels: ['approved'] },
    },
    {
      name: 'the creation of an issue',
      request: { method: 'POST', url: '/repos/owner/demo/issues', title: 'title', body: TEXT },
    },
    { name: 'a merge', request: { method: 'PUT', url: '/repos/owner/demo/pulls/6/merge' } },
    { name: 'a reading', request: { method: 'GET', url: COMMENT_PATH } },
    { name: 'another host', request: { ...comment, url: `https://example.com${COMMENT_PATH}` } },
    { name: 'another base address', request: { ...comment, baseUrl: 'https://example.com' } },
    {
      name: 'a redirect that is followed',
      request: { ...comment, request: { redirect: 'follow' } },
    },
  ])('refuses $name before anything is sent', async ({ request }) => {
    await expect(start().request(request)).rejects.toThrow('is refused');
    expect(github.requestList).toEqual([]);
  });

  it('refuses GraphQL', async () => {
    await expect(start().graphql('{ viewer { login } }')).rejects.toThrow('is refused');
    expect(github.requestList).toEqual([]);
  });

  it('refuses to remove the label when nobody asked for it, and to post without a text', async () => {
    await expect(start({ labelName: null }).request(removal)).rejects.toThrow('is refused');
    await expect(start({ body: null }).request(comment)).rejects.toThrow('is refused');
    await expect(
      start({ body: null }).request({ method: 'POST', url: COMMENT_PATH, body: null }),
    ).rejects.toThrow('is refused');
    expect(github.requestList).toEqual([]);
  });
});
