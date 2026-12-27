import { ConsoleLogger } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { OLD_LABEL, setApprovablePull } from '../helpers/approval';
import { setStoppedIssue } from '../helpers/comment';
import { TOKEN, useLiveApp } from '../helpers/live-app';
import { HEAD } from '../helpers/live-queue';
import { useDecidableGitHub } from '../helpers/local-github';

const PATH_LIST = ['/api/queue?timeZone=UTC', '/api/health', '/api/unknown'];

const TEXT = 'The words of the owner.';

const github = useDecidableGitHub();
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
});
