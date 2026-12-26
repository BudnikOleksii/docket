import type { IncomingHttpHeaders, IncomingMessage, Server, ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';

import { createHash } from 'node:crypto';
import { EventEmitter, once } from 'node:events';
import { createServer } from 'node:http';
import { text as readText } from 'node:stream/consumers';
import { setTimeout as wait } from 'node:timers/promises';
import { isDeepStrictEqual } from 'node:util';
import { afterAll, afterEach, beforeAll, beforeEach, expect } from 'vitest';

interface RecordedRequest {
  method: string;
  path: string;
  headers: IncomingHttpHeaders;
  /** Only of a request that writes. */
  body?: string;
}

interface Answer {
  status?: number;
  headers?: Record<string, string>;
  body?: unknown;
  delayMs?: number;
  /** Answers when this is over. */
  until?: Promise<unknown>;
  isBroken?: boolean;
}

export interface LocalIssue {
  number: number;
  updatedAt: string;
  title?: string;
  body?: string;
  labelNameList?: string[];
  labelEventList?: { labelName: string; createdAt: string; actorLogin?: string }[];
  commentList?: { body: string; createdAt: string }[];
}

export interface LocalPull extends LocalIssue {
  /** Without it the pull request is closed, merged or not. */
  isOpen?: boolean;
  isDraft?: boolean;
  /** The repository of the branch: another one is a fork, null a deleted fork. */
  headRepository?: string | null;
  mergedAt: string | null;
  headSha?: string;
  branch?: string;
  /** Without it GitHub knows no push of the branch. */
  pushedAt?: string;
  /** The pushes before the one of the head. */
  olderPushList?: { headSha: string; pushedAt: string }[];
  authorLogin?: string;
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

interface RequestSelector {
  method?: string;
  /** The path after the repository, without its query. */
  rest: string;
  /** Which one of the requests that fit, counted from now. */
  count?: number;
}

interface PushOptions {
  headSha: string;
  pushedAt: string;
}

const OK = 200;
const NOT_MODIFIED = 304;
const NOT_FOUND = 404;
const DEFAULT_PAGE_SIZE = 30;
const DEFAULT_ADDED_COUNT = 2;
const LOOPBACK = '127.0.0.1';
const REPOSITORY_PATH = /^\/repos\/(?<fullName>[^/]+\/[^/]+)\/(?<rest>.+)$/u;
const PULL_PATH = /^pulls\/(?<number>\d+)$/u;
const ITEM_PATH = /^(?:pulls|issues)\/(?<number>\d+)\/(?<kind>files|comments|events)$/u;

const LABEL_LIST_PATH = /^issues\/(?<number>\d+)\/labels$/u;
const LABEL_PATH = /^issues\/(?<number>\d+)\/labels\/(?<name>[^/]+)$/u;

const NOT_FOUND_ANSWER: Answer = { status: NOT_FOUND, body: { message: 'Not Found' } };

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
  body: item.body ?? null,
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
  user: { login: pull.authorLogin ?? 'owner' },
  state: pull.isOpen === true ? 'open' : 'closed',
  html_url: `https://github.com/${fullName}/pull/${pull.number}`,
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

  return pull === undefined ? NOT_FOUND_ANSWER : { body: preparePull(pull, fullName) };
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

/** The newest first. */
const getPushList = (pull: LocalPull): PushOptions[] => [
  ...(pull.pushedAt === undefined ? [] : [{ headSha: getHeadSha(pull), pushedAt: pull.pushedAt }]),
  ...(pull.olderPushList ?? []),
];

const prepareActivityList = ({ pullList }: LocalRepository, ref: string | null): unknown[] =>
  pullList.flatMap((pull) =>
    ref === `refs/heads/${getBranch(pull)}`
      ? getPushList(pull).map(({ headSha, pushedAt }) => ({
          ref,
          after: headSha,
          timestamp: pushedAt,
          activity_type: 'push',
        }))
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
    ? (item?.labelEventList ?? []).map(({ labelName, createdAt, actorLogin = 'owner' }) => ({
        event: 'labeled',
        actor: { login: actorLogin },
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

const checkIsWriting = ({ method }: Pick<RecordedRequest, 'method'>): boolean => method !== 'GET';

const recordRequest = async (request: IncomingMessage): Promise<RecordedRequest> => {
  const { method = '', url: path = '', headers } = request;

  return checkIsWriting({ method })
    ? { method, path, headers, body: await readText(request) }
    : { method, path, headers };
};

const getRest = (path: string): string =>
  REPOSITORY_PATH.exec(path.replace(/\?.*$/u, ''))?.groups?.['rest'] ?? '';

/** Whole seconds, as GitHub has them. */
const formatNow = (): string => new Date().toISOString().replace(/\.\d+Z$/u, 'Z');

/**
 * Plays the part of GitHub that Docket uses: pages, ETags, a 304 without a `Link` header, and the
 * two writes of a label. A label that is there already gets no new event.
 */
export class LocalGitHub {
  readonly repositoryByName = new Map<string, LocalRepository>();

  requestList: RecordedRequest[] = [];

  /** What it answers to a write replaces the write: GitHub then changed nothing. */
  intercept: Intercept = () => undefined;

  /** The login of the token. */
  tokenLogin = 'owner';

  private changeList: ((request: RecordedRequest) => void)[] = [];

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

  get writeList(): Pick<RecordedRequest, 'body' | 'method' | 'path'>[] {
    return this.requestList
      .filter(checkIsWriting)
      .map(({ method, path, body = '' }) => ({ method, path, body }));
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
    this.tokenLogin = 'owner';
    this.changeList = [];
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

  /** The same for one request of a kind, a write included: then it is right after the write. */
  changeAfterRequest(
    { method = 'GET', rest, count = 1 }: RequestSelector,
    change: () => void,
  ): void {
    let seenCount = 0;
    this.changeList.push((request) => {
      seenCount += request.method === method && getRest(request.path) === rest ? 1 : 0;

      if (seenCount === count) {
        seenCount = Number.POSITIVE_INFINITY;
        change();
      }
    });
  }

  /** Keeps the answers to the requests with this part of the path until `release` is called. */
  holdAnswers(pathPart: string): { isReached: Promise<unknown>; release: () => void } {
    const signals = new EventEmitter();
    const isReached = once(signals, 'reached');
    const isReleased = once(signals, 'released');
    this.intercept = ({ path }) => {
      if (!path.includes(pathPart)) {
        return undefined;
      }

      signals.emit('reached');

      return { until: isReleased };
    };

    return { isReached, release: () => signals.emit('released') };
  }

  getPull(number: number, fullName = 'owner/demo'): LocalPull {
    const pull = this.repositoryByName
      .get(fullName)
      ?.pullList.find((entry) => entry.number === number);

    if (pull === undefined) {
      throw new Error(`The local GitHub has no pull request ${fullName}#${number}`);
    }

    return pull;
  }

  push(number: number, { headSha, pushedAt }: PushOptions): void {
    const pull = this.getPull(number);
    const olderPushList = getPushList(pull);
    Object.assign(pull, { headSha, pushedAt, updatedAt: pushedAt, olderPushList });
  }

  private async handle(request: IncomingMessage, response: ServerResponse): Promise<void> {
    const recorded = await recordRequest(request);
    const { headers } = recorded;
    this.requestList.push(recorded);
    const answer = this.answer(recorded);
    this.changeList.forEach((change) => {
      change(recorded);
    });
    await answer.until;
    await wait(answer.delayMs ?? 0);

    if (answer.isBroken === true) {
      response.destroy();
    } else {
      sendAnswer({ answer, response, knownEtag: headers['if-none-match'] });
    }
  }

  private answer(recorded: RecordedRequest): Answer {
    return checkIsWriting(recorded)
      ? (this.intercept(recorded) ?? this.write(recorded))
      : { ...this.prepareAnswer(recorded), ...this.intercept(recorded) };
  }

  private write({ method, path, body = '' }: RecordedRequest): Answer {
    const { fullName = '', rest = '' } = REPOSITORY_PATH.exec(path)?.groups ?? {};
    const isAddition = method === 'POST';
    const { number, name = '' } =
      (isAddition ? LABEL_LIST_PATH : LABEL_PATH).exec(rest)?.groups ?? {};
    const pull = this.repositoryByName
      .get(fullName)
      ?.pullList.find((entry) => entry.number === Number(number));

    if (pull === undefined || !['POST', 'DELETE'].includes(method)) {
      return NOT_FOUND_ANSWER;
    }

    return isAddition
      ? this.addLabels(pull, (JSON.parse(body) as { labels: string[] }).labels)
      : LocalGitHub.removeLabel(pull, decodeURIComponent(name));
  }

  private addLabels(pull: LocalPull, addedNameList: string[]): Answer {
    const labelNameList = pull.labelNameList ?? [];
    const newNameList = addedNameList.filter((name) => !labelNameList.includes(name));
    const createdAt = formatNow();
    pull.labelNameList = [...labelNameList, ...newNameList];
    pull.labelEventList = [
      ...(pull.labelEventList ?? []),
      ...newNameList.map((labelName) => ({ labelName, createdAt, actorLogin: this.tokenLogin })),
    ];
    pull.updatedAt = createdAt;

    return { body: pull.labelNameList.map((name) => ({ name })) };
  }

  private static removeLabel(pull: LocalPull, labelName: string): Answer {
    if (pull.labelNameList?.includes(labelName) !== true) {
      return { status: NOT_FOUND, body: { message: 'Label does not exist' } };
    }

    pull.labelNameList = pull.labelNameList.filter((name) => name !== labelName);
    pull.updatedAt = formatNow();

    return { body: pull.labelNameList.map((name) => ({ name })) };
  }

  private prepareAnswer({ path }: RecordedRequest): Answer {
    const url = new URL(path, this.baseUrl);
    const { fullName = '', rest = '' } = REPOSITORY_PATH.exec(url.pathname)?.groups ?? {};
    const repository = this.repositoryByName.get(fullName);

    if (repository === undefined || (rest.startsWith('contents/') && repository.config === null)) {
      return NOT_FOUND_ANSWER;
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

const useGitHub = (checkRequests: (github: LocalGitHub) => void): LocalGitHub => {
  const github = new LocalGitHub();

  beforeAll(async () => {
    await github.start();
  });

  beforeEach(() => {
    github.reset();
  });

  afterEach(() => {
    checkRequests(github);
  });

  afterAll(async () => {
    await github.stop();
  });

  return github;
};

/** After every test it checks that nothing but `GET` was sent. */
export const useLocalGitHub = (): LocalGitHub =>
  useGitHub(({ writeList }) => {
    expect(writeList).toEqual([]);
  });

/** The only two writes that Docket may send, here for `owner/demo` #5. */
export const ADDITION = {
  method: 'POST',
  path: '/repos/owner/demo/issues/5/labels',
  body: '{"labels":["approved"]}',
};
export const REMOVAL = {
  method: 'DELETE',
  path: '/repos/owner/demo/issues/5/labels/approved',
  body: '',
};

/** After every test it checks that each write was exactly one of the two of `owner/demo` #5. */
export const useWritableGitHub = (): LocalGitHub =>
  useGitHub(({ writeList }) => {
    expect(
      writeList.filter(
        (write) => !isDeepStrictEqual(write, ADDITION) && !isDeepStrictEqual(write, REMOVAL),
      ),
    ).toEqual([]);
  });
