import { ConsoleLogger } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { TOKEN, useLiveApp } from '../helpers/live-app';
import { useLocalGitHub } from '../helpers/local-github';

const PATH_LIST = ['/api/queue?timeZone=UTC', '/api/health', '/api/unknown'];

const github = useLocalGitHub();
const context = useLiveApp();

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
});
