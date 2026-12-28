import { beforeEach, describe, expect, it } from 'vitest';

import type { IssueTarget } from './issue-target';

import {
  prepareIssueWrite,
  useIssueGitHub,
  useLocalGitHub,
} from '../../../test/helpers/local-github';
import { createIssueOctokit } from './create-octokit';
import { GitHubClient } from './github-client';

const TOKEN = 'github_pat_known';
const TITLE = ' Fix "it" ';
const TEXT = '  Broken.\r\n\r\n**See** #5. ';
const TARGET: IssueTarget = { owner: 'owner', name: 'demo', title: TITLE, body: TEXT };
const PATH = '/repos/owner/demo/issues';
const FIRST_NUMBER = 12;

const createClient = (baseUrl: string) =>
  new GitHubClient({ token: TOKEN, baseUrl, requestTimeoutMs: 500 }).createIssueClient(TARGET);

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

describe('IssueClient', () => {
  const github = useIssueGitHub();

  beforeEach(() => {
    github.repositoryByName.set('owner/demo', { pullList: [] });
  });

  it('creates an issue with exactly the title and the text, and gives its number', async () => {
    expect(await createClient(github.baseUrl).create()).toBe(FIRST_NUMBER);
    expect(github.writeList).toEqual([prepareIssueWrite(TITLE, TEXT)]);
    expect(github.pathList).toEqual([PATH]);
    expect(github.requestList[0]?.headers.authorization).toBe(`token ${TOKEN}`);
  });

  it.each([
    { status: 401, code: 'TOKEN_REFUSED' },
    { status: 403, code: 'ACCESS_DENIED' },
    { status: 404, code: 'ACCESS_DENIED' },
    { status: 410, code: 'ANSWER_NOT_READABLE' },
    { status: 422, code: 'ANSWER_NOT_READABLE' },
    { status: 429, code: 'LIMIT_REACHED' },
    { status: 502, code: 'GITHUB_NOT_ANSWERING' },
    { status: 200, code: 'ANSWER_NOT_READABLE' },
    { status: 201, code: 'ANSWER_NOT_READABLE' },
    { status: 202, code: 'ANSWER_NOT_READABLE' },
    { status: 304, code: 'ANSWER_NOT_READABLE' },
  ])('turns the status $status without an issue into $code', async ({ status, code }) => {
    github.intercept = ({ headers }) => ({ status, body: { message: headers.authorization } });
    const error = await getError(createClient(github.baseUrl).create());

    expect(error).toMatchObject({ code, status, message: code });
    expect(JSON.stringify(error)).not.toContain(TOKEN);
    expect(github.requestList).toHaveLength(1);
  });

  it.each([
    { number: 0 },
    { number: -1 },
    { number: 1.5 },
    { number: '12' },
    { number: null },
    // The column of the table takes one less.
    { number: 2_147_483_648 },
  ])('does not read the number $number', async ({ number }) => {
    github.intercept = () => ({ status: 201, body: { number } });

    expect(await getError(createClient(github.baseUrl).create())).toMatchObject({
      code: 'ANSWER_NOT_READABLE',
      status: 201,
    });
  });

  it('gives up after the time limit', async () => {
    github.intercept = () => ({ delayMs: 1000, body: {} });

    expect(await getError(createClient(github.baseUrl).create())).toMatchObject({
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
        body: { number: FIRST_NUMBER },
      });

      expect(await getError(createClient(github.baseUrl).create())).toMatchObject({
        code: 'ANSWER_NOT_READABLE',
        status,
      });
      expect(github.pathList).toEqual([PATH]);
    },
  );
});

describe('the octokit of an issue', () => {
  const github = useLocalGitHub();
  const start = () => createIssueOctokit({ token: TOKEN, baseUrl: github.baseUrl, target: TARGET });
  const creation = { method: 'POST', url: PATH, title: TITLE, body: TEXT } as const;

  it.each<{ name: string; request: WriteRequest }>([
    { name: 'another title', request: { ...creation, title: TITLE.trim() } },
    { name: 'another text', request: { ...creation, body: TEXT.trim() } },
    { name: 'no title', request: { method: 'POST', url: PATH, body: TEXT } },
    { name: 'no text', request: { method: 'POST', url: PATH, title: TITLE } },
    { name: 'labels', request: { ...creation, labels: ['ready'] } },
    { name: 'an empty list of labels', request: { ...creation, labels: [] } },
    { name: 'assignees', request: { ...creation, assignees: ['owner'] } },
    { name: 'a milestone', request: { ...creation, milestone: 1 } },
    { name: 'another field', request: { ...creation, type: 'Bug' } },
    { name: 'another repository', request: { ...creation, url: '/repos/owner/other/issues' } },
    { name: 'a query', request: { ...creation, url: `${PATH}?x=1` } },
    { name: 'the change of an issue', request: { ...creation, method: 'PATCH', url: `${PATH}/5` } },
    {
      name: 'the end of an issue',
      request: { method: 'PATCH', url: `${PATH}/5`, state: 'closed' },
    },
    { name: 'a comment', request: { method: 'POST', url: `${PATH}/5/comments`, body: TEXT } },
    {
      name: 'the addition of a label',
      request: { method: 'POST', url: `${PATH}/5/labels`, labels: ['approved'] },
    },
    {
      name: 'the removal of a label',
      request: { method: 'DELETE', url: `${PATH}/5/labels/needs%20human` },
    },
    { name: 'a merge', request: { method: 'PUT', url: '/repos/owner/demo/pulls/5/merge' } },
    { name: 'a reading', request: { method: 'GET', url: PATH } },
    { name: 'another host', request: { ...creation, url: `https://example.com${PATH}` } },
    { name: 'another base address', request: { ...creation, baseUrl: 'https://example.com' } },
    {
      name: 'a redirect that is followed',
      request: { ...creation, request: { redirect: 'follow' } },
    },
  ])('refuses $name before anything is sent', async ({ request }) => {
    await expect(start().request(request)).rejects.toThrow('is refused');
    expect(github.requestList).toEqual([]);
  });

  it('refuses GraphQL', async () => {
    await expect(start().graphql('{ viewer { login } }')).rejects.toThrow('is refused');
    expect(github.requestList).toEqual([]);
  });
});
