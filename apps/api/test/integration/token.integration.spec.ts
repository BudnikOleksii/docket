import { ConsoleLogger } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { LiveApp } from '../helpers/live-app';

import { OLD_LABEL, setApprovablePull } from '../helpers/approval';
import { setStoppedIssue } from '../helpers/comment';
import { TOKEN, useLiveApp } from '../helpers/live-app';
import { HEAD, preparePull } from '../helpers/live-queue';
import { useDecidableGitHub, useIssueGitHub } from '../helpers/local-github';

const PATH_LIST = ['/api/queue?timeZone=UTC', '/api/health', '/api/unknown'];

const OK = 200;

const TEXT = 'The words of the owner.';

const TITLE = 'The title of the owner';

const github = useDecidableGitHub();
const issueGitHub = useIssueGitHub();
const context = useLiveApp();

const checkIsAdded = (): boolean => github.writeList.some(({ method }) => method === 'POST');

const captureOutput = (): string[] => {
  const outputList: string[] = [];
  const keep = (part: unknown): boolean => {
    outputList.push(part instanceof Error ? `${part.stack} ${JSON.stringify(part)}` : String(part));

    return true;
  };

  for (const stream of [process.stdout, process.stderr]) {
    vi.spyOn(stream, 'write').mockImplementation(keep);
  }

  for (const method of ['debug', 'error', 'info', 'log', 'warn'] as const) {
    vi.spyOn(console, method).mockImplementation((...partList: unknown[]) => {
      partList.forEach(keep);
    });
  }

  return outputList;
};

/** `owner/demo` #1 is a row without questions, and it is read already. */
const startWithRow = async (): Promise<LiveApp> => {
  const now = new Date().toISOString();
  issueGitHub.repositoryByName.set('owner/demo', {
    pullList: [preparePull({ number: 1, commentList: [], updatedAt: now, mergedAt: now })],
  });
  const app = await context.start({ gitHubUrl: issueGitHub.baseUrl, logger: new ConsoleLogger() });
  await app.fetchQueue();

  return app;
};

/** With the rows of the list after each of the two. */
const addAndRemove = async () => {
  github.repositoryByName.set('owner/demo', { pullList: [preparePull({ number: 1 })] });
  const app = await context.start({
    gitHubUrl: github.baseUrl,
    repositoryNameList: [],
    logger: new ConsoleLogger(),
  });
  const answer = await app.addRepository('owner/demo');
  const rowList = await context.queryRows('select * from repository');
  const removal = await app.removeRepository('owner/demo');

  return {
    answer,
    rowList,
    removal,
    lastRowList: await context.queryRows('select * from repository'),
  };
};

/** The connection is the first one, so that nothing which another one meets can stop it. */
const fetchOneAfterTheOther = async () => {
  const app = await context.start({ gitHubUrl: github.baseUrl, logger: new ConsoleLogger() });
  const connection = await app.fetchPath({ path: '/api/connection' });
  const list = await app.fetchPath({ path: '/api/repositories' });

  return [connection, list, await app.fetchPath({ path: '/api/queue?timeZone=UTC' })];
};

describe('the token', () => {
  let outputList: string[] = [];

  beforeEach(() => {
    outputList = captureOutput();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    { answer: { status: 401 }, line: 'owner/demo: TOKEN_REFUSED, HTTP status 401' },
    { answer: { isBroken: true }, line: 'owner/demo: GITHUB_NOT_ANSWERING, HTTP status none' },
    { answer: { status: 500 }, line: 'owner/demo: GITHUB_NOT_ANSWERING, HTTP status 500' },
  ])('is in no answer and no output after $line', async ({ answer, line }) => {
    github.intercept = ({ headers: { authorization } }) => ({
      ...answer,
      headers: { deprecation: 'true', sunset: String(authorization) },
      body: { message: `Bad credentials: ${authorization}` },
    });
    const app = await context.start({ gitHubUrl: github.baseUrl, logger: new ConsoleLogger() });
    const answerList = await Promise.all(PATH_LIST.map(async (path) => app.fetchPath({ path })));

    expect(github.requestList[0]?.headers.authorization).toContain(TOKEN);
    expect(outputList.join('\n')).toContain(line);
    expect(outputList.join('\n')).not.toContain(TOKEN);
    expect(answerList[0]).toMatchObject({ status: 200, body: expect.stringContaining('since') });
    expect(JSON.stringify(answerList)).not.toContain(TOKEN);
  });

  it.each<{ step: string; checkFails: (method: string) => boolean; code: string }>([
    { step: 'nothing', checkFails: () => false, code: 'APPROVED' },
    { step: 'the first read', checkFails: () => true, code: 'GITHUB_FAILED' },
    { step: 'the removal', checkFails: (method) => method === 'DELETE', code: 'GITHUB_FAILED' },
    { step: 'the addition', checkFails: (method) => method === 'POST', code: 'GITHUB_FAILED' },
    {
      step: 'the check after it',
      checkFails: (method) => method === 'GET' && checkIsAdded(),
      code: 'GITHUB_FAILED',
    },
  ])('is nowhere after an approval that fails at $step', async ({ checkFails, code }) => {
    setApprovablePull(github, OLD_LABEL);
    github.intercept = ({ method, headers: { authorization } }) =>
      checkFails(method)
        ? {
            status: 403,
            headers: { deprecation: 'true', sunset: String(authorization) },
            body: { message: `Forbidden: ${authorization}` },
          }
        : undefined;
    const app = await context.start({ gitHubUrl: github.baseUrl, logger: new ConsoleLogger() });
    const answer = await app.approve({ headSha: HEAD });
    const decisionList = await context.queryRows('select * from decision');

    expect(github.requestList.every(({ headers }) => headers.authorization?.includes(TOKEN))).toBe(
      true,
    );
    expect(decisionList).toMatchObject([{ result: code }]);
    expect(outputList.join('\n').includes('owner/demo#5: ACCESS_DENIED, HTTP status 403')).toBe(
      code === 'GITHUB_FAILED',
    );
    expect(outputList.join('\n')).not.toContain(TOKEN);
    expect(JSON.stringify([answer, decisionList])).not.toContain(TOKEN);
  });

  it.each<{ step: string; checkFails: (method: string) => boolean; code: string }>([
    { step: 'nothing', checkFails: () => false, code: 'POSTED' },
    { step: 'the first read', checkFails: () => true, code: 'GITHUB_FAILED' },
    { step: 'the comment', checkFails: (method) => method === 'POST', code: 'GITHUB_FAILED' },
    { step: 'the removal', checkFails: (method) => method === 'DELETE', code: 'GITHUB_FAILED' },
  ])(
    'is nowhere after an answer that fails at $step, and neither is its text',
    async ({ checkFails, code }) => {
      setStoppedIssue(github);
      github.intercept = ({ method, body = '', headers: { authorization } }) =>
        checkFails(method)
          ? { status: 403, body: { message: `Forbidden: ${authorization} ${body}` } }
          : undefined;
      const app = await context.start({ gitHubUrl: github.baseUrl, logger: new ConsoleLogger() });
      const answer = await app.comment({ body: TEXT, resume: true });
      const decisionList = await context.queryRows('select * from decision');
      const everything = JSON.stringify([answer, decisionList, outputList]);

      expect(decisionList).toMatchObject([{ kind: 'COMMENT', head_sha: null, result: code }]);
      expect(everything.includes('owner/demo#6: ACCESS_DENIED, HTTP status 403')).toBe(
        code === 'GITHUB_FAILED',
      );
      expect([TOKEN, TEXT].filter((secret) => everything.includes(secret))).toEqual([]);
    },
  );

  it.each([
    { answer: undefined, code: undefined },
    { answer: { status: 401 }, code: 'TOKEN_REFUSED' },
    { answer: { status: 403 }, code: 'ACCESS_DENIED' },
    { answer: { status: 404 }, code: 'ACCESS_DENIED' },
    { answer: { status: 500 }, code: 'GITHUB_NOT_ANSWERING' },
    { answer: { isBroken: true }, code: 'GITHUB_NOT_ANSWERING' },
  ])(
    'is nowhere after an adding that GitHub answers with $answer, and a removal',
    async ({ answer: failure, code }) => {
      github.intercept = ({ headers: { authorization } }) =>
        failure && { ...failure, body: { message: `Refused: ${authorization}` } };
      const { answer, rowList, ...rest } = await addAndRemove();
      const everything = JSON.stringify([answer, rowList, rest, outputList]);

      expect(github.requestList[0]?.headers.authorization).toContain(TOKEN);
      expect(answer).toMatchObject(
        code === undefined
          ? { status: 200 }
          : { status: 502, answer: { code: 'GITHUB_FAILED', gitHubFailureCode: code } },
      );
      expect(rowList).toHaveLength(code === undefined ? 1 : 0);
      expect(everything.includes(`owner/demo: ${code}`)).toBe(code !== undefined);
      expect(everything).not.toContain(TOKEN);
    },
  );

  it.each([
    { answer: undefined, line: undefined },
    { answer: { status: 401 }, line: 'TOKEN_REFUSED, HTTP status 401' },
    { answer: { status: 403 }, line: 'ACCESS_DENIED, HTTP status 403' },
    { answer: { status: 404 }, line: 'ANSWER_NOT_READABLE, HTTP status 404' },
    { answer: { status: 500 }, line: 'GITHUB_NOT_ANSWERING, HTTP status 500' },
    { answer: { isBroken: true }, line: 'GITHUB_NOT_ANSWERING, HTTP status none' },
  ])(
    'is not in the connection, the list and the queue when GitHub answers with $answer',
    async ({ answer: failure, line }) => {
      github.repositoryByName.set('owner/demo', { pullList: [preparePull({ number: 1 })] });
      github.intercept = ({ headers: { authorization } }) => ({
        ...failure,
        headers: { deprecation: 'true', sunset: String(authorization) },
        ...(failure && { body: { message: `Refused: ${authorization}` } }),
      });
      const answerList = await fetchOneAfterTheOther();
      const everything = JSON.stringify([answerList, outputList]);

      expect(github.requestList[0]).toMatchObject({
        path: '/user',
        headers: { authorization: expect.stringContaining(TOKEN) },
      });
      expect(answerList.map(({ status }) => status)).toEqual([OK, OK, OK]);
      expect(everything.includes(`connection: ${line}`)).toBe(line !== undefined);
      expect(everything).not.toContain(TOKEN);
    },
  );

  it.each([
    { status: undefined, code: 'CREATED', line: undefined },
    { status: 401, code: 'GITHUB_FAILED', line: 'TOKEN_REFUSED, HTTP status 401' },
    { status: 403, code: 'GITHUB_FAILED', line: 'ACCESS_DENIED, HTTP status 403' },
    { status: 422, code: 'GITHUB_FAILED', line: 'ANSWER_NOT_READABLE, HTTP status 422' },
    { status: 500, code: 'GITHUB_FAILED', line: 'GITHUB_NOT_ANSWERING, HTTP status 500' },
  ])(
    'is nowhere after an issue that GitHub answers with $status, and neither are its title and text',
    async ({ status, code, line }) => {
      const app = await startWithRow();
      issueGitHub.intercept = ({ body = '', headers: { authorization } }) =>
        status === undefined
          ? undefined
          : { status, body: { message: `Refused: ${authorization} ${body}` } };
      const answer = await app.createIssue({ title: TITLE, body: TEXT });
      const decisionList = await context.queryRows('select * from decision');
      const everything = JSON.stringify([answer, decisionList, outputList]);

      expect(issueGitHub.writeList).toHaveLength(1);
      expect(decisionList).toMatchObject([{ kind: 'ISSUE', head_sha: null, result: code }]);
      expect(everything.includes(`owner/demo#1: ${line}`)).toBe(line !== undefined);
      expect([TOKEN, TITLE, TEXT].filter((secret) => everything.includes(secret))).toEqual([]);
    },
  );
});
