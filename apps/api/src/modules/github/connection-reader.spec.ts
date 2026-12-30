import { describe, expect, it, vi } from 'vitest';

import { useLocalGitHub } from '../../../test/helpers/local-github';
import { ConnectionReader } from './connection-reader';
import { GitHubClient } from './github-client';
import { GitHubError } from './github-error';

type OnFailure = ConstructorParameters<typeof ConnectionReader>[0]['onFailure'];

const DEMO = { owner: 'owner', name: 'demo' };
const OTHER = { owner: 'owner', name: 'other' };
const REQUEST_TIMEOUT_MS = 200;
/** No request waits so long. */
const TOO_LONG_MS = 400;
const DELAY_MS = 50;
const CHECK_LIMIT_MS = 100;
const REQUESTS_OF_TWO = 9;
const LIMIT = { status: 429, headers: { 'retry-after': '60' }, body: {} };
const PART_LIST = ['branches', 'issues', 'pulls'];

const github = useLocalGitHub();

const setRepositories = (...nameList: string[]): void => {
  nameList.forEach((name) => {
    github.repositoryByName.set(`owner/${name}`, { pullList: [] });
  });
};

const read = async ({
  repositoryList = [DEMO],
  signal = new AbortController().signal,
  onFailure = vi.fn<OnFailure>(),
}: Partial<ConstructorParameters<typeof ConnectionReader>[0]> = {}) =>
  new ConnectionReader({
    client: new GitHubClient({
      token: 'github_pat_known',
      baseUrl: github.baseUrl,
      requestTimeoutMs: REQUEST_TIMEOUT_MS,
    }),
    repositoryList,
    signal,
    onFailure,
  }).read();

const readError = async (options?: Parameters<typeof read>[0]): Promise<unknown> =>
  read(options).then(
    () => undefined,
    (error: unknown) => error,
  );

const readStates = async () => {
  const { repositoryList } = await read();

  return repositoryList.map(({ reading, writing }) => `${reading} ${writing}`);
};

const checkIsPart = (path: string, part: string): boolean =>
  path.startsWith(`/repos/owner/demo/${part}`);

describe('the login', () => {
  it('is the one of the token, and each repository is asked for with one entry of each kind', async () => {
    setRepositories('demo');
    github.tokenLogin = 'someone';

    expect(await read()).toEqual({
      login: 'someone',
      repositoryList: [{ ...DEMO, reading: 'WORKS', writing: 'NOT_KNOWN' }],
    });
    const [first, second, ...partPathList] = github.pathList;

    expect([first, second]).toEqual(['/user', '/repos/owner/demo']);
    expect(partPathList.toSorted()).toEqual(
      PART_LIST.map((part) => `/repos/owner/demo/${part}?per_page=1`),
    );
  });

  it('is enough for an empty list', async () => {
    expect(await read({ repositoryList: [] })).toEqual({ login: 'owner', repositoryList: [] });
    expect(github.pathList).toEqual(['/user']);
  });

  it.each([
    { answer: { status: 401 }, code: 'TOKEN_REFUSED' },
    { answer: { status: 403 }, code: 'ACCESS_DENIED' },
    { answer: { status: 404 }, code: 'ANSWER_NOT_READABLE' },
    { answer: { status: 500 }, code: 'GITHUB_NOT_ANSWERING' },
    { answer: { isBroken: true }, code: 'GITHUB_NOT_ANSWERING' },
    { answer: { delayMs: TOO_LONG_MS }, code: 'GITHUB_NOT_ANSWERING' },
    { answer: { body: { login: null } }, code: 'ANSWER_NOT_READABLE' },
    { answer: LIMIT, code: 'LIMIT_REACHED' },
  ])('ends the check with $code when GitHub answers $answer', async ({ answer, code }) => {
    setRepositories('demo');
    github.intercept = () => answer;
    const onFailure = vi.fn<OnFailure>();

    expect(await readError({ onFailure })).toMatchObject({ code });
    expect(github.pathList).toEqual(['/user']);
    expect(onFailure).toHaveBeenCalledExactlyOnceWith('connection', expect.any(GitHubError));
  });

  it('is not asked for after the end of the time', async () => {
    const onFailure = vi.fn<OnFailure>();

    expect(await readError({ signal: AbortSignal.abort(), onFailure })).toMatchObject({
      code: 'GITHUB_NOT_ANSWERING',
    });
    expect(github.requestList).toEqual([]);
    expect(onFailure).not.toHaveBeenCalled();
  });
});

describe('the state of a repository', () => {
  it.each([
    { answer: { status: 403 }, expected: 'NO_ACCESS NO_ACCESS' },
    { answer: { status: 404 }, expected: 'NO_ACCESS NO_ACCESS' },
    { answer: { status: 410 }, expected: 'NOT_KNOWN NOT_KNOWN' },
    { answer: { status: 500 }, expected: 'NOT_KNOWN NOT_KNOWN' },
    { answer: { isBroken: true }, expected: 'NOT_KNOWN NOT_KNOWN' },
    { answer: { body: { archived: 'no' } }, expected: 'NOT_KNOWN NOT_KNOWN' },
  ])('is $expected when GitHub answers $answer for it', async ({ answer, expected }) => {
    setRepositories('demo');
    github.intercept = ({ path }) => (path === '/repos/owner/demo' ? answer : undefined);

    expect(await readStates()).toEqual([expected]);
    expect(github.pathList).toEqual(['/user', '/repos/owner/demo']);
  });

  it.each(
    PART_LIST.flatMap((part) => [
      { part, answer: { status: 403 }, reading: 'NO_ACCESS' },
      { part, answer: { status: 404 }, reading: 'NO_ACCESS' },
      { part, answer: { status: 410 }, reading: 'NOT_KNOWN' },
      { part, answer: { status: 500 }, reading: 'NOT_KNOWN' },
      { part, answer: { isBroken: true }, reading: 'NOT_KNOWN' },
      { part, answer: { body: {} }, reading: 'NOT_KNOWN' },
    ]),
  )('has the reading $reading when $part gets $answer', async ({ part, answer, reading }) => {
    setRepositories('demo');
    github.intercept = ({ path }) => (checkIsPart(path, part) ? answer : undefined);

    expect(await readStates()).toEqual([`${reading} NOT_KNOWN`]);
  });

  it('has no access when one part is refused and another one does not answer', async () => {
    setRepositories('demo');
    github.intercept = ({ path }) => {
      if (checkIsPart(path, 'pulls')) {
        return { status: 403 };
      }

      return checkIsPart(path, 'branches') ? { status: 500 } : undefined;
    };

    expect(await readStates()).toEqual(['NO_ACCESS NOT_KNOWN']);
  });

  it('has no access for writing when it is archived, also when its reading is not known', async () => {
    github.repositoryByName.set('owner/demo', { pullList: [], isArchived: true });

    expect(await readStates()).toEqual(['WORKS NO_ACCESS']);

    github.intercept = ({ path }) => (checkIsPart(path, 'issues') ? { status: 500 } : undefined);

    expect(await readStates()).toEqual(['NOT_KNOWN NO_ACCESS']);
  });

  it('does not depend on the permissions that GitHub names', async () => {
    const permissions = { pull: true, push: false, triage: false };
    github.repositoryByName.set('owner/demo', { pullList: [], permissions });

    expect(await readStates()).toEqual(['WORKS NOT_KNOWN']);
  });
});

describe('two repositories', () => {
  const options = { repositoryList: [DEMO, OTHER] };

  it('stay in the order of the list when the first one answers last', async () => {
    setRepositories('demo', 'other');
    github.intercept = ({ path }) =>
      path.startsWith('/repos/owner/demo') ? { delayMs: DELAY_MS } : undefined;
    const { repositoryList } = await read(options);

    expect(repositoryList.map(({ name }) => name)).toEqual(['demo', 'other']);
    expect(github.requestList).toHaveLength(REQUESTS_OF_TWO);
  });

  it('do not change each other, and a failure has the name of its repository', async () => {
    setRepositories('demo');
    const onFailure = vi.fn<OnFailure>();

    expect(await read({ ...options, onFailure })).toEqual({
      login: 'owner',
      repositoryList: [
        { ...DEMO, reading: 'WORKS', writing: 'NOT_KNOWN' },
        { ...OTHER, reading: 'NO_ACCESS', writing: 'NO_ACCESS' },
      ],
    });
    expect(onFailure).toHaveBeenCalledExactlyOnceWith(
      'owner/other',
      expect.objectContaining({ status: 404 }),
    );
  });

  it.each(['/repos/owner/other', '/repos/owner/other/issues?per_page=1'])(
    'are nothing when the token is refused at %s',
    async (refusedPath) => {
      setRepositories('demo', 'other');
      github.intercept = ({ path }) => (path === refusedPath ? { status: 401 } : undefined);

      expect(await readError(options)).toMatchObject({ code: 'TOKEN_REFUSED' });
    },
  );

  it('keep what is known when a limit comes after it', async () => {
    setRepositories('demo', 'other');
    github.intercept = ({ path }) =>
      path === '/repos/owner/other' ? { ...LIMIT, delayMs: DELAY_MS } : undefined;

    expect(await read(options)).toEqual({
      login: 'owner',
      repositoryList: [
        { ...DEMO, reading: 'WORKS', writing: 'NOT_KNOWN' },
        { ...OTHER, reading: 'NOT_KNOWN', writing: 'NOT_KNOWN' },
      ],
    });
  });

  it('send nothing more after a limit', async () => {
    const slowNameList = ['first', 'second', 'third', 'fourth'];
    const nameList = ['other', ...slowNameList, 'late'];
    setRepositories(...nameList);
    github.intercept = ({ path }) => {
      if (path === '/repos/owner/other') {
        return LIMIT;
      }

      return path === '/user' ? undefined : { delayMs: DELAY_MS };
    };
    const { repositoryList } = await read({
      repositoryList: nameList.map((name) => ({ owner: 'owner', name })),
    });

    expect(repositoryList).toEqual(
      nameList.map((name) => ({
        owner: 'owner',
        name,
        reading: 'NOT_KNOWN',
        writing: 'NOT_KNOWN',
      })),
    );
    expect(github.pathList.toSorted()).toEqual(
      ['/user', ...['other', ...slowNameList].map((name) => `/repos/owner/${name}`)].toSorted(),
    );
  });

  it('are not known without an answer until the end of the time', async () => {
    setRepositories('demo', 'other');
    github.intercept = ({ path }) =>
      path.startsWith('/repos/owner/other') ? { delayMs: TOO_LONG_MS } : undefined;

    expect(await read({ ...options, signal: AbortSignal.timeout(CHECK_LIMIT_MS) })).toMatchObject({
      login: 'owner',
      repositoryList: [
        { name: 'demo', reading: 'WORKS' },
        { name: 'other', reading: 'NOT_KNOWN', writing: 'NOT_KNOWN' },
      ],
    });
  });
});
