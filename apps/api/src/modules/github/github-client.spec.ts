import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { useLocalGitHub } from '../../../test/helpers/local-github';
import { createOctokit } from './create-octokit';
import { GitHubClient } from './github-client';

const TOKEN = 'github_pat_known';
const PATH = '/repos/owner/demo/pulls?per_page=2&page=1';
const REQUEST_TIMEOUT_MS = 2000;
const SECOND_MS = 1000;
const NOW = new Date('2026-12-24T13:10:00Z');
const schema = z.array(z.object({ number: z.number() }));
const pullList = Array.from({ length: 3 }, (_value, number) => ({
  number,
  updatedAt: `2026-12-24T12:0${number}:00Z`,
  mergedAt: null,
}));

const github = useLocalGitHub();

const fetchAnswer = async ({
  stored,
  signal = new AbortController().signal,
  requestTimeoutMs = REQUEST_TIMEOUT_MS,
}: {
  stored?: { etag: string | null; hasNextPage: boolean; data: { number: number }[] };
  signal?: AbortSignal;
  requestTimeoutMs?: number;
} = {}) =>
  new GitHubClient({ token: TOKEN, baseUrl: github.baseUrl, requestTimeoutMs }).fetchAnswer({
    path: PATH,
    schema,
    stored,
    signal,
  });

const startOctokit = () => createOctokit({ token: TOKEN, baseUrl: github.baseUrl });

const fetchError = async (options: Parameters<typeof fetchAnswer>[0] = {}): Promise<unknown> =>
  fetchAnswer(options).then(
    () => undefined,
    (error: unknown) => error,
  );

afterEach(() => {
  vi.useRealTimers();
});

describe('GitHubClient', () => {
  it('returns the data the schema names, the ETag and that there is a next page', async () => {
    github.repositoryByName.set('owner/demo', { pullList });

    expect(await fetchAnswer()).toEqual({
      etag: expect.stringMatching(/^W\/"/u),
      hasNextPage: true,
      data: [{ number: 2 }, { number: 1 }],
    });
    expect(github.requestList).toMatchObject([
      { path: PATH, headers: { authorization: `token ${TOKEN}` } },
    ]);
    expect(github.requestList[0]?.headers).not.toHaveProperty('if-none-match');
  });

  it('repeats the ETag and returns the stored answer when nothing changed', async () => {
    github.repositoryByName.set('owner/demo', { pullList });
    const stored = await fetchAnswer();

    expect(await fetchAnswer({ stored })).toBe(stored);
    expect(github.requestList[1]?.headers['if-none-match']).toBe(stored.etag);
  });

  it('returns the new answer when the ETag is old', async () => {
    github.repositoryByName.set('owner/demo', { pullList });
    const stored = { etag: 'W/"old"', hasNextPage: false, data: [] };

    expect(await fetchAnswer({ stored })).toMatchObject({ data: [{ number: 2 }, { number: 1 }] });
  });

  it.each([
    { status: 401, code: 'TOKEN_REFUSED' },
    { status: 403, code: 'ACCESS_DENIED' },
    { status: 404, code: 'ANSWER_NOT_READABLE' },
    { status: 422, code: 'ANSWER_NOT_READABLE' },
    { status: 429, code: 'LIMIT_REACHED' },
    { status: 500, code: 'GITHUB_NOT_ANSWERING' },
    { status: 502, code: 'GITHUB_NOT_ANSWERING' },
  ])('turns the status $status into $code after one request', async ({ status, code }) => {
    github.intercept = ({ headers }) => ({ status, body: { message: headers.authorization } });
    const error = await fetchError();

    expect(error).toMatchObject({ code, status, message: code });
    expect(JSON.stringify(error)).not.toContain(TOKEN);
    expect(error).not.toHaveProperty('cause');
    expect(github.requestList).toHaveLength(1);
  });

  it('does not read an answer that does not fit the schema', async () => {
    github.intercept = () => ({ body: { message: 'something else' } });

    expect(await fetchError()).toMatchObject({ code: 'ANSWER_NOT_READABLE' });
  });

  it('says that GitHub does not answer when the connection breaks', async () => {
    github.intercept = () => ({ isBroken: true });

    expect(await fetchError()).toMatchObject({ code: 'GITHUB_NOT_ANSWERING', status: undefined });
    expect(github.requestList).toHaveLength(1);
  });

  it('gives up a request after the time limit', async () => {
    github.intercept = () => ({ delayMs: 500 });

    expect(await fetchError({ requestTimeoutMs: 50 })).toMatchObject({
      code: 'GITHUB_NOT_ANSWERING',
    });
  });

  it('gives up a request that is aborted', async () => {
    expect(await fetchError({ signal: AbortSignal.abort() })).toMatchObject({
      code: 'GITHUB_NOT_ANSWERING',
    });
    expect(github.requestList).toEqual([]);
  });

  const reset = String(new Date('2026-12-24T13:40:00Z').getTime() / SECOND_MS);

  it.each([
    {
      name: 'retry-after comes first',
      headers: { 'retry-after': '120', 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': reset },
      end: '2026-12-24T13:12:00Z',
    },
    {
      name: 'the reset counts when nothing remains',
      headers: { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': reset },
      end: '2026-12-24T13:40:00Z',
    },
    {
      name: 'the reset says nothing when requests remain',
      headers: { 'x-ratelimit-remaining': '4000', 'x-ratelimit-reset': reset },
      end: '2026-12-24T13:11:00Z',
    },
  ])('knows when the limit ends: $name', async ({ headers, end }) => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
    github.intercept = () => ({
      status: 403,
      headers,
      body: { message: 'You have exceeded a secondary rate limit.' },
    });

    expect(await fetchError()).toMatchObject({ code: 'LIMIT_REACHED', limitEndsAt: new Date(end) });
  });
});

describe('createOctokit', () => {
  it.each(['POST', 'PUT', 'PATCH', 'DELETE'] as const)(
    'refuses %s before anything is sent',
    async (method) => {
      await expect(
        startOctokit().request({ method, url: '/repos/owner/demo/issues' }),
      ).rejects.toThrow(`Docket only reads GitHub: ${method} is refused`);
      expect(github.requestList).toEqual([]);
    },
  );

  it('refuses GraphQL and the typed methods that write', async () => {
    await expect(startOctokit().graphql('{ viewer { login } }')).rejects.toThrow('is refused');
    await expect(
      startOctokit().rest.issues.create({ owner: 'owner', repo: 'demo', title: 'title' }),
    ).rejects.toThrow('is refused');
    expect(github.requestList).toEqual([]);
  });
});
