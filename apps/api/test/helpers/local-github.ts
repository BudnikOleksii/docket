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

export interface LocalIssue {
  number: number;
  updatedAt: string;
  title?: string;
  labelNameList?: string[];
  labelEventList?: { labelName: string; createdAt: string }[];
  commentList?: { body: string; createdAt: string }[];
}

export interface LocalPull extends LocalIssue {
  /** Without it the pull request is closed, merged or not. */
  isOpen?: boolean;
  isDraft?: boolean;
  /** The repository of the branch: another one is a fork, null a deleted fork. */
  headRepository?: string | null;
  mergedAt: string | null;
  body?: string;
  headSha?: string;
  branch?: string;
  /** Without it GitHub knows no push of the branch. */
  pushedAt?: string;
  fileNameList?: string[];
  /** For a test that needs more of a file than its name; it wins over `fileNameList`. */
  fileList?: LocalFile[];
}

interface LocalFile {
  filename: string;
  previousFilename?: string;
  status?: string;
  additions?: number;
  deletions?: number;
  /** Without it GitHub sends no diff. */
  patch?: string;
}

interface LocalRepository {
  pullList: LocalPull[];
  issueList?: LocalIssue[];
  config?: unknown;
}

type Intercept = (request: RecordedRequest) => Answer | undefined;

const OK = 200;
const NOT_MODIFIED = 304;
const NOT_FOUND = 404;
const DEFAULT_PAGE_SIZE = 30;
const DEFAULT_ADDED_COUNT = 2;
const LOOPBACK = '127.0.0.1';
const REPOSITORY_PATH = /^\/repos\/(?<fullName>[^/]+\/[^/]+)\/(?<rest>.+)$/u;
const PULL_PATH = /^pulls\/(?<number>\d+)$/u;
const ITEM_PATH = /^(?:pulls|issues)\/(?<number>\d+)\/(?<kind>files|comments|events)$/u;

const CREATED_AT = '2026-12-24T08:00:00Z';

export const DEFAULT_CONFIG = {
  humans: ['owner'],
  labels: { approved: 'approved', needsHuman: 'needs human', needsInput: 'needs input' },
  riskyPaths: ['scripts/afk/**'],
  project: { branchPrefix: 'DOCKET-' },
};

const prepareEntry = (item: LocalIssue) => ({
  number: item.number,
  title: item.title ?? `feat: change ${item.number}`,
  body: null,
  user: { login: 'owner' },
  created_at: CREATED_AT,
  updated_at: item.updatedAt,
  labels: (item.labelNameList ?? []).map((name) => ({ name, color: 'ffffff' })),
});

const getHeadSha = ({ headSha, number }: LocalPull): string => headSha ?? `sha-${number}`;

const getBranch = ({ branch, number }: LocalPull): string => branch ?? `branch-${number}`;

const prepareHeadRepository = ({ headRepository }: LocalPull, fullName: string) =>
  headRepository === null ? null : { full_name: headRepository ?? fullName };

const preparePull = (pull: LocalPull, fullName: string) => ({
  ...prepareEntry(pull),
  html_url: `https://github.com/${fullName}/pull/${pull.number}`,
  body: pull.body ?? null,
  draft: pull.isDraft ?? false,
  merged_at: pull.mergedAt,
  head: {
    sha: getHeadSha(pull),
    ref: getBranch(pull),
    repo: prepareHeadRepository(pull, fullName),
  },
  base: { ref: 'main', repo: { full_name: fullName } },
});

const preparePullList = (
  { pullList }: LocalRepository,
  fullName: string,
  state: string | null,
): unknown[] =>
  pullList
    .filter(({ isOpen = false }) => isOpen === (state === 'open'))
    .toSorted((left, right) => right.updatedAt.localeCompare(left.updatedAt))
    .map((pull) => preparePull(pull, fullName));

const prepareSinglePull = (
  { pullList }: LocalRepository,
  fullName: string,
  number: number,
): Answer => {
  const pull = pullList.find((entry) => entry.number === number);

  return pull === undefined
    ? { status: NOT_FOUND, body: { message: 'Not Found' } }
    : { body: preparePull(pull, fullName) };
};

const prepareIssueEntry = (issue: LocalIssue, fullName: string) => ({
  ...prepareEntry(issue),
  html_url: `https://github.com/${fullName}/issues/${issue.number}`,
});

/** GitHub lists open pull requests as issues too. */
const prepareIssueList = (
  { pullList, issueList = [] }: LocalRepository,
  fullName: string,
): unknown[] => [
  ...issueList.map((issue) => prepareIssueEntry(issue, fullName)),
  ...pullList
    .filter(({ isOpen }) => isOpen)
    .map((pull) => Object.assign(prepareIssueEntry(pull, fullName), { pull_request: {} })),
];

const prepareActivityList = ({ pullList }: LocalRepository, ref: string | null): unknown[] =>
  pullList.flatMap((pull) =>
    pull.pushedAt !== undefined && ref === `refs/heads/${getBranch(pull)}`
      ? [{ ref, after: getHeadSha(pull), timestamp: pull.pushedAt, activity_type: 'push' }]
      : [],
  );

const prepareFile = ({
  filename,
  previousFilename,
  status = 'modified',
  additions = DEFAULT_ADDED_COUNT,
  deletions = 1,
  patch,
}: LocalFile) => ({
  filename,
  previous_filename: previousFilename,
  status,
  additions,
  deletions,
  patch,
});

const prepareItemPart = (
  item: Partial<LocalPull> | undefined,
  kind: string | undefined,
): unknown[] => {
  if (kind === 'files') {
    const fileList = item?.fileList ?? (item?.fileNameList ?? []).map((filename) => ({ filename }));

    return fileList.map((file) => prepareFile(file));
  }

  return kind === 'events'
    ? (item?.labelEventList ?? []).map(({ labelName, createdAt }) => ({
        event: 'labeled',
        actor: { login: 'owner' },
        created_at: createdAt,
        label: { name: labelName },
      }))
    : (item?.commentList ?? []).map(({ body, createdAt }, index) => ({
        id: index,
        user: { login: 'owner' },
        created_at: createdAt,
        body,
      }));
};

const prepareEntryList = (
  { pathname, searchParams }: URL,
  repository: LocalRepository,
): unknown[] => {
  const { fullName = '', rest = '' } = REPOSITORY_PATH.exec(pathname)?.groups ?? {};
  const { number, kind } = ITEM_PATH.exec(rest)?.groups ?? {};

  if (number !== undefined) {
    const itemList: Partial<LocalPull>[] = [
      ...repository.pullList,
      ...(repository.issueList ?? []),
    ];

    return prepareItemPart(
      itemList.find((item) => item.number === Number(number)),
      kind,
    );
  }

  if (rest === 'activity') {
    return prepareActivityList(repository, searchParams.get('ref'));
  }

  return rest === 'issues'
    ? prepareIssueList(repository, fullName)
    : preparePullList(repository, fullName, searchParams.get('state'));
};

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

  /** Changes GitHub once, right after it prepared the answer to a request with this part. */
  changeAfter(pathPart: string, change: () => void): void {
    this.intercept = ({ path }) => {
      if (path.includes(pathPart)) {
        this.intercept = () => undefined;
        change();
      }

      return undefined;
    };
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

    if (repository === undefined || (rest.startsWith('contents/') && repository.config === null)) {
      return { status: NOT_FOUND, body: { message: 'Not Found' } };
    }

    const pullNumber = PULL_PATH.exec(rest)?.groups?.['number'];

    if (pullNumber !== undefined) {
      return prepareSinglePull(repository, fullName, Number(pullNumber));
    }

    return rest === 'contents/afk.config.json'
      ? { body: prepareConfigFile(repository.config ?? DEFAULT_CONFIG) }
      : this.preparePage(url, prepareEntryList(url, repository));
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
