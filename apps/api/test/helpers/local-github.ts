import type { IncomingHttpHeaders, IncomingMessage, Server, ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';

import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { setTimeout as wait } from 'node:timers/promises';
import { afterAll, afterEach, beforeAll, beforeEach, expect } from 'vitest';

interface RecordedRequest {
  method: string;
  path: string;
  headers: IncomingHttpHeaders;
}

interface Answer {
  status?: number;
  headers?: Record<string, string>;
  body?: unknown;
  delayMs?: number;
  isBroken?: boolean;
}

export interface LocalPull {
  number: number;
  updatedAt: string;
  mergedAt: string | null;
  headSha?: string;
  title?: string;
  fileNameList?: string[];
  commentList?: { body: string; createdAt: string }[];
}

interface LocalRepository {
  pullList: LocalPull[];
  config?: unknown;
}

type Intercept = (request: RecordedRequest) => Answer | undefined;

const OK = 200;
const NOT_MODIFIED = 304;
const NOT_FOUND = 404;
const DEFAULT_PAGE_SIZE = 30;
const LOOPBACK = '127.0.0.1';
const REPOSITORY_PATH = /^\/repos\/(?<fullName>[^/]+\/[^/]+)\/(?<rest>.+)$/u;
const ITEM_PATH = /^(?:pulls|issues)\/(?<number>\d+)\/(?<kind>files|comments)$/u;

const preparePull = (pull: LocalPull, fullName: string) => ({
  number: pull.number,
  title: pull.title ?? `feat: change ${pull.number}`,
  html_url: `https://github.com/${fullName}/pull/${pull.number}`,
  body: null,
  user: { login: 'owner' },
  updated_at: pull.updatedAt,
  merged_at: pull.mergedAt,
  head: { sha: pull.headSha ?? `sha-${pull.number}` },
  labels: [{ name: 'a field that Docket does not read' }],
});

const prepareItemPart = (pull: LocalPull | undefined, kind: string | undefined): unknown[] =>
  kind === 'files'
    ? (pull?.fileNameList ?? []).map((filename) => ({ filename, status: 'modified' }))
    : (pull?.commentList ?? []).map(({ body, createdAt }, index) => ({
        id: index,
        user: { login: 'owner' },
        created_at: createdAt,
        body,
      }));

const prepareConfigFile = (config: unknown) => ({
  type: 'file',
  encoding: 'base64',
  content: Buffer.from(typeof config === 'string' ? config : JSON.stringify(config)).toString(
    'base64',
  ),
});

interface SendAnswerOptions {
  answer: Answer;
  response: ServerResponse;
  knownEtag: string | undefined;
}

const sendAnswer = ({
  answer: { status = OK, headers, body },
  response,
  knownEtag,
}: SendAnswerOptions): void => {
  const text = JSON.stringify(body);
  const etag = `W/"${createHash('sha256').update(text).digest('hex')}"`;

  if (status === OK && knownEtag === etag) {
    response.writeHead(NOT_MODIFIED, { etag }).end();
  } else {
    response
      .writeHead(status, { 'content-type': 'application/json; charset=utf-8', etag, ...headers })
      .end(text);
  }
};

/** Plays the part of GitHub that Docket reads: pages, ETags and a 304 without a `Link` header. */
export class LocalGitHub {
  readonly repositoryByName = new Map<string, LocalRepository>();

  requestList: RecordedRequest[] = [];

  intercept: Intercept = () => undefined;

  private readonly server: Server = createServer((request, response) => {
    void this.handle(request, response);
  });

  get baseUrl(): string {
    const { port } = this.server.address() as AddressInfo;

    return `http://${LOOPBACK}:${port}`;
  }

  get pathList(): string[] {
    return this.requestList.map(({ path }) => path);
  }

  async start(): Promise<void> {
    this.server.listen(0, LOOPBACK);
    await once(this.server, 'listening');
  }

  async stop(): Promise<void> {
    this.server.closeAllConnections();
    this.server.close();
    await once(this.server, 'close');
  }

  reset(): void {
    this.repositoryByName.clear();
    this.requestList = [];
    this.intercept = () => undefined;
  }

  private async handle(request: IncomingMessage, response: ServerResponse): Promise<void> {
    const { method = '', url: path = '', headers } = request;
    const recorded = { method, path, headers };
    this.requestList.push(recorded);
    const answer = { ...this.prepareAnswer(recorded), ...this.intercept(recorded) };
    await wait(answer.delayMs ?? 0);

    if (answer.isBroken === true) {
      response.destroy();
    } else {
      sendAnswer({ answer, response, knownEtag: headers['if-none-match'] });
    }
  }

  private prepareAnswer({ path }: RecordedRequest): Answer {
    const url = new URL(path, this.baseUrl);
    const { fullName = '', rest = '' } = REPOSITORY_PATH.exec(url.pathname)?.groups ?? {};
    const repository = this.repositoryByName.get(fullName);
    const { pullList = [], config = { humans: ['owner'] } } = repository ?? {};

    if (repository === undefined || (rest.startsWith('contents/') && config === null)) {
      return { status: NOT_FOUND, body: { message: 'Not Found' } };
    }

    if (rest === 'contents/afk.config.json') {
      return { body: prepareConfigFile(config) };
    }

    const { number, kind } = ITEM_PATH.exec(rest)?.groups ?? {};

    return this.preparePage(
      url,
      number === undefined
        ? pullList
            .toSorted((left, right) => right.updatedAt.localeCompare(left.updatedAt))
            .map((pull) => preparePull(pull, fullName))
        : prepareItemPart(
            pullList.find((pull) => pull.number === Number(number)),
            kind,
          ),
    );
  }

  private preparePage({ searchParams }: URL, entryList: unknown[]): Answer {
    const size = Number(searchParams.get('per_page') ?? DEFAULT_PAGE_SIZE);
    const end = Number(searchParams.get('page') ?? 1) * size;

    return {
      headers: entryList.length > end ? { link: `<${this.baseUrl}/next>; rel="next"` } : {},
      body: entryList.slice(end - size, end),
    };
  }
}

const checkIsWriting = ({ method }: RecordedRequest): boolean => method !== 'GET';

/** After every test it checks that nothing but `GET` was sent. */
export const useLocalGitHub = (): LocalGitHub => {
  const github = new LocalGitHub();

  beforeAll(async () => {
    await github.start();
  });

  beforeEach(() => {
    github.reset();
  });

  afterEach(() => {
    expect(github.requestList.filter(checkIsWriting)).toEqual([]);
  });

  afterAll(async () => {
    await github.stop();
  });

  return github;
};
