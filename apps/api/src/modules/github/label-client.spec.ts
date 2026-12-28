import { beforeEach, describe, expect, it } from 'vitest';

import {
  ADDITION,
  REMOVAL,
  useLocalGitHub,
  useWritableGitHub,
} from '../../../test/helpers/local-github';
import { createLabelOctokit } from './create-octokit';
import { GitHubClient } from './github-client';

const TOKEN = 'github_pat_known';
const TARGET = { owner: 'owner', name: 'demo', number: 5, labelName: 'approved' };
const PULL = { number: 5, updatedAt: '2026-12-24T11:00:00Z', mergedAt: null, isOpen: true };
const LABEL_PATH = '/repos/owner/demo/issues/5/labels';

const createClient = (baseUrl: string, labelName = 'approved') =>
  new GitHubClient({ token: TOKEN, baseUrl, requestTimeoutMs: 500 }).createLabelClient({
    ...TARGET,
    labelName,
  });

interface LabelRequest {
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

describe('LabelClient', () => {
  const github = useWritableGitHub();

  beforeEach(() => {
    github.repositoryByName.set('owner/demo', {
      pullList: [{ ...PULL, labelNameList: ['ready'] }],
    });
  });

  it('adds and removes the label, and gives the labels that are there then', async () => {
    const client = createClient(github.baseUrl);

    expect(await client.add()).toEqual(['ready', 'approved']);
    expect(await client.remove()).toEqual(['ready']);
    expect(github.writeList).toEqual([ADDITION, REMOVAL]);
    expect(github.requestList[0]?.headers.authorization).toBe(`token ${TOKEN}`);
  });

  it.each([
    { status: 401, code: 'TOKEN_REFUSED' },
    { status: 403, code: 'ACCESS_DENIED' },
    { status: 404, code: 'ACCESS_DENIED' },
    { status: 422, code: 'ANSWER_NOT_READABLE' },
    { status: 429, code: 'LIMIT_REACHED' },
    { status: 502, code: 'GITHUB_NOT_ANSWERING' },
    { status: 201, code: 'ANSWER_NOT_READABLE' },
    { status: 304, code: 'ANSWER_NOT_READABLE' },
  ])('turns the status $status of the addition into $code', async ({ status, code }) => {
    github.intercept = ({ headers }) => ({ status, body: { message: headers.authorization } });
    const error = await getError(createClient(github.baseUrl).add());

    expect(error).toMatchObject({ code, status, message: code });
    expect(JSON.stringify(error)).not.toContain(TOKEN);
    expect(github.requestList).toHaveLength(1);
  });

  it('keeps the status 404 of the removal apart: the label is not there', async () => {
    expect(await getError(createClient(github.baseUrl).remove())).toMatchObject({ status: 404 });
  });

  it('does not take another answer for a list of labels', async () => {
    github.intercept = () => ({ body: { message: 'fine' } });

    expect(await getError(createClient(github.baseUrl).add())).toMatchObject({
      code: 'ANSWER_NOT_READABLE',
      status: 200,
    });
  });

  it('gives up after the time limit', async () => {
    github.intercept = () => ({ delayMs: 1000, body: [] });

    expect(await getError(createClient(github.baseUrl).add())).toMatchObject({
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
        body: [{ name: 'approved' }],
      });

      expect(await getError(createClient(github.baseUrl).add())).toMatchObject({
        code: 'ANSWER_NOT_READABLE',
        status,
      });
      expect(github.pathList).toEqual([LABEL_PATH]);
    },
  );

  it.each(['', '.', '..', '\uD800'])('refuses the label name %j', (labelName) => {
    expect(() => createClient(github.baseUrl, labelName)).toThrow('CONFIG_NOT_READABLE');
  });
});

describe('LabelClient with a name that has special characters', () => {
  const github = useLocalGitHub();

  it.each(['a/b', '../5', 'a?b#c', '100%', 'ok {x} :y', "it's (ok)!*~", 'схвалено'])(
    'keeps %j inside its own part of the address',
    async (labelName) => {
      const client = createClient(github.baseUrl, labelName);
      // Read as an answer of its own, so the check for writes after the test has nothing to see.
      github.intercept = () => ({ body: [] });
      await client.remove();
      const [request] = github.requestList;
      github.requestList = [];

      expect(request?.path.startsWith(`${LABEL_PATH}/`)).toBe(true);
      expect(request?.path.split('/')).toHaveLength(LABEL_PATH.split('/').length + 1);
      expect(decodeURIComponent(request?.path.slice(LABEL_PATH.length + 1) ?? '')).toBe(labelName);
    },
  );
});

describe('the octokit of an approval', () => {
  const github = useLocalGitHub();
  const start = () => createLabelOctokit({ token: TOKEN, baseUrl: github.baseUrl, target: TARGET });
  const addition = { method: 'POST', url: LABEL_PATH, labels: ['approved'] } as const;

  it.each<{ name: string; request: LabelRequest }>([
    { name: 'another label', request: { ...addition, labels: ['ready'] } },
    { name: 'two labels', request: { ...addition, labels: ['approved', 'ready'] } },
    { name: 'no label', request: { ...addition, labels: [] } },
    { name: 'more in the body', request: { ...addition, state: 'closed' } },
    {
      name: 'the body as a list',
      request: { method: 'POST', url: LABEL_PATH, data: ['approved'] },
    },
    { name: 'another number', request: { ...addition, url: '/repos/owner/demo/issues/6/labels' } },
    {
      name: 'a longer number',
      request: { ...addition, url: '/repos/owner/demo/issues/55/labels' },
    },
    {
      name: 'another repository',
      request: { ...addition, url: '/repos/owner/other/issues/5/labels' },
    },
    { name: 'a query', request: { ...addition, url: `${LABEL_PATH}?x=1` } },
    { name: 'the removal of all labels', request: { method: 'DELETE', url: LABEL_PATH } },
    {
      name: 'the removal of another label',
      request: { method: 'DELETE', url: `${LABEL_PATH}/ready` },
    },
    {
      name: 'a removal with a body',
      request: { method: 'DELETE', url: `${LABEL_PATH}/approved`, labels: ['approved'] },
    },
    { name: 'the replacement of all labels', request: { ...addition, method: 'PUT' } },
    {
      name: 'a comment',
      request: { method: 'POST', url: '/repos/owner/demo/issues/5/comments', body: 'text' },
    },
    {
      name: 'the creation of an issue',
      request: { method: 'POST', url: '/repos/owner/demo/issues', title: 'title', body: 'text' },
    },
    { name: 'a merge', request: { method: 'PUT', url: '/repos/owner/demo/pulls/5/merge' } },
    { name: 'a reading', request: { method: 'GET', url: LABEL_PATH } },
    {
      name: 'another host',
      request: { ...addition, url: `https://example.com${LABEL_PATH}` },
    },
    { name: 'another base address', request: { ...addition, baseUrl: 'https://example.com' } },
    {
      name: 'a redirect that is followed',
      request: { ...addition, request: { redirect: 'follow' } },
    },
  ])('refuses $name before anything is sent', async ({ request }) => {
    await expect(start().request(request)).rejects.toThrow('is refused');
    expect(github.requestList).toEqual([]);
  });

  it('refuses GraphQL and typed methods', async () => {
    const pull = { owner: 'owner', repo: 'demo' };

    await expect(start().graphql('{ viewer { login } }')).rejects.toThrow('is refused');
    await expect(start().rest.pulls.merge({ ...pull, pull_number: 5 })).rejects.toThrow(
      'is refused',
    );
    await expect(
      start().rest.issues.addLabels({ ...pull, issue_number: 6, labels: ['approved'] }),
    ).rejects.toThrow('is refused');
    expect(github.requestList).toEqual([]);
  });
});
