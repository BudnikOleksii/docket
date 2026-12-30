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
  commentList?: LocalComment[];
  /** An issue is open without it, a pull request is then closed, merged or not. */
  isOpen?: boolean;
}

interface LocalComment {
  body: string;
  createdAt: string;
  authorLogin?: string;
}

export interface LocalPull extends LocalIssue {
  isDraft?: boolean;
  /** The repository of the branch: another one is a fork, null a deleted fork. */
  headRepository?: string | null;
  mergedAt: string | null;
  /** The commit on the base branch; without a merge the one of the test merge of GitHub. */
  mergeCommitSha?: string;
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
  isArchived?: boolean;
  /** Only for the test that shows that Docket does not read them. */
  permissions?: Record<string, boolean>;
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
const CREATED = 201;
const MOVED = 301;
const NOT_FOUND = 404;
/** In a path such as `/repos/owner/demo/pulls`. */
const OWNER_INDEX = 2;
const NAME_PART_COUNT = 2;
const FIRST_REPOSITORY_ID = 1001;
const FIRST_CREATED_NUMBER = 12;
const DEFAULT_PAGE_SIZE = 30;
const DEFAULT_ADDED_COUNT = 2;
const LOOPBACK = '127.0.0.1';
const USER_PATH = '/user';
const REPOSITORY_ROOT_PATH = /^\/repos\/(?<fullName>[^/]+\/[^/]+)$/u;
const REPOSITORY_PATH = /^\/repos\/(?<fullName>[^/]+\/[^/]+)\/(?<rest>.+)$/u;
const PULL_PATH = /^pulls\/(?<number>\d+)$/u;
const ISSUE_PATH = /^issues\/(?<number>\d+)$/u;
const ISSUE_LIST_PATH = /^issues$/u;
const COMMENT_LIST_PATH = /^issues\/(?<number>\d+)\/comments$/u;
const ITEM_PATH = /^(?:pulls|issues)\/(?<number>\d+)\/(?<kind>files|comments|events)$/u;

const LABEL_LIST_PATH = /^issues\/(?<number>\d+)\/labels$/u;
const LABEL_PATH = /^issues\/(?<number>\d+)\/labels\/(?<name>[^/]+)$/u;

const WRITE_LIST = [
  { method: 'POST', pattern: ISSUE_LIST_PATH },
  { method: 'POST', pattern: LABEL_LIST_PATH },
  { method: 'POST', pattern: COMMENT_LIST_PATH },
  { method: 'DELETE', pattern: LABEL_PATH },
];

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

const getMergeCommitSha = ({ mergeCommitSha, mergedAt, number }: LocalPull): string | null =>
  mergeCommitSha ?? (mergedAt === null ? null : `merge-${number}`);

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
  merge_commit_sha: getMergeCommitSha(pull),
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

const preparePullEntry = (pull: LocalPull, fullName: string) => ({
  ...prepareIssueEntry(pull, fullName),
  pull_request: {},
});

/** An issue or a pull request, open or closed. */
const prepareSingleIssue = (
  { pullList, issueList = [] }: LocalRepository,
  fullName: string,
  number: number,
): Answer => {
  const checkHasNumber = (item: LocalIssue): boolean => item.number === number;
  const issue = issueList.find(checkHasNumber);
  const pull = pullList.find(checkHasNumber);

  if (issue !== undefined) {
    const state = issue.isOpen === false ? 'closed' : 'open';

    return { body: { ...prepareIssueEntry(issue, fullName), state } };
  }

  return pull === undefined
    ? NOT_FOUND_ANSWER
    : {
        body: {
          ...preparePullEntry(pull, fullName),
          state: pull.isOpen === true ? 'open' : 'closed',
        },
      };
};

/** GitHub lists open pull requests as issues too. */
const prepareIssueList = (
  { pullList, issueList = [] }: LocalRepository,
  fullName: string,
): unknown[] => [
  ...issueList
    .filter(({ isOpen }) => isOpen !== false)
    .map((issue) => prepareIssueEntry(issue, fullName)),
  ...pullList.filter(({ isOpen }) => isOpen).map((pull) => preparePullEntry(pull, fullName)),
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

const prepareComment = ({ body, createdAt, authorLogin = 'owner' }: LocalComment, id: number) => ({
  id,
  user: { login: authorLogin },
  created_at: createdAt,
  body,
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
    : (item?.commentList ?? []).map((comment, index) => prepareComment(comment, index));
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

  if (rest === 'branches') {
    return [{ name: 'main' }];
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

const checkIsOnlyHeld = (answer: Answer): boolean =>
  isDeepStrictEqual(Object.keys(answer), ['until']);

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

const prepareSingleItem = (
  repository: LocalRepository,
  fullName: string,
  rest: string,
): Answer | undefined => {
  const pullNumber = PULL_PATH.exec(rest)?.groups?.['number'];

  if (pullNumber !== undefined) {
    return prepareSinglePull(repository, fullName, Number(pullNumber));
  }

  const issueNumber = ISSUE_PATH.exec(rest)?.groups?.['number'];

  return issueNumber === undefined
    ? undefined
    : prepareSingleIssue(repository, fullName, Number(issueNumber));
};

/**
 * Plays the part of GitHub that Docket uses: pages, ETags, a 304 without a `Link` header, and the
 * writes of a label, of a comment and of an issue. A label that is there already gets no new event.
 */
export class LocalGitHub {
  readonly repositoryByName = new Map<string, LocalRepository>();

  requestList: RecordedRequest[] = [];

  /**
   * What it answers to a write replaces the write: GitHub then changed nothing. A write whose answer
   * is only held did happen.
   */
  intercept: Intercept = () => undefined;

  /** The login of the token. */
  tokenLogin = 'owner';

  /** The number of the next issue that is created. */
  nextIssueNumber = FIRST_CREATED_NUMBER;

  /** Of each repository that was asked for; it stays when the repository is renamed. */
  private readonly idByName = new Map<string, number>();

  private readonly newNameByOldName = new Map<string, string>();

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
    this.nextIssueNumber = FIRST_CREATED_NUMBER;
    this.idByName.clear();
    this.newNameByOldName.clear();
    this.changeList = [];
  }

  /** From now on every address with the old name gets a 301 to the one with the new name. */
  rename(oldName: string, newName: string): void {
    const repository = this.repositoryByName.get(oldName);

    if (repository === undefined) {
      throw new Error(`The local GitHub has no repository ${oldName}`);
    }

    this.idByName.set(newName, this.getId(oldName));
    this.repositoryByName.set(newName, repository);
    this.repositoryByName.delete(oldName);
    this.newNameByOldName.set(oldName, newName);
  }

  getId(fullName: string): number {
    const id = this.idByName.get(fullName) ?? FIRST_REPOSITORY_ID + this.idByName.size;
    this.idByName.set(fullName, id);

    return id;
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

  /** An issue or a pull request. */
  findItem(number: number, fullName = 'owner/demo'): LocalIssue | undefined {
    const { pullList = [], issueList = [] } = this.repositoryByName.get(fullName) ?? {};

    return [...pullList, ...issueList].find((entry) => entry.number === number);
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
    const intercepted = this.intercept(recorded);

    if (!checkIsWriting(recorded)) {
      return { ...this.prepareAnswer(recorded), ...intercepted };
    }

    return intercepted === undefined || checkIsOnlyHeld(intercepted)
      ? { ...this.write(recorded), ...intercepted }
      : intercepted;
  }

  private write({ method, path, body = '' }: RecordedRequest): Answer {
    const { fullName = '', rest = '' } = REPOSITORY_PATH.exec(path)?.groups ?? {};
    const write = WRITE_LIST.find((entry) => entry.method === method && entry.pattern.test(rest));

    if (write?.pattern === ISSUE_LIST_PATH) {
      return this.createIssue(fullName, JSON.parse(body) as { title: string; body: string });
    }

    const { number, name = '' } = write?.pattern.exec(rest)?.groups ?? {};
    const item = this.findItem(Number(number), fullName);

    if (item === undefined) {
      return NOT_FOUND_ANSWER;
    }

    return method === 'DELETE'
      ? LocalGitHub.removeLabel(item, decodeURIComponent(name))
      : this.add(item, JSON.parse(body) as { labels: string[] } | { body: string });
  }

  private createIssue(fullName: string, content: { title: string; body: string }): Answer {
    const repository = this.repositoryByName.get(fullName);

    if (repository === undefined) {
      return NOT_FOUND_ANSWER;
    }

    const issue = { ...content, number: this.nextIssueNumber, updatedAt: formatNow() };
    this.nextIssueNumber += 1;
    repository.issueList = [...(repository.issueList ?? []), issue];

    return { status: CREATED, body: { ...prepareIssueEntry(issue, fullName), state: 'open' } };
  }

  private add(item: LocalIssue, content: { labels: string[] } | { body: string }): Answer {
    return 'labels' in content
      ? this.addLabels(item, content.labels)
      : this.addComment(item, content.body);
  }

  private addComment(item: LocalIssue, body: string): Answer {
    const createdAt = formatNow();
    const comment = { body, createdAt, authorLogin: this.tokenLogin };
    const commentList = item.commentList ?? [];
    item.commentList = [...commentList, comment];
    item.updatedAt = createdAt;

    return { status: CREATED, body: prepareComment(comment, commentList.length) };
  }

  private addLabels(item: LocalIssue, addedNameList: string[]): Answer {
    const labelNameList = item.labelNameList ?? [];
    const newNameList = addedNameList.filter((name) => !labelNameList.includes(name));
    const createdAt = formatNow();
    item.labelNameList = [...labelNameList, ...newNameList];
    item.labelEventList = [
      ...(item.labelEventList ?? []),
      ...newNameList.map((labelName) => ({ labelName, createdAt, actorLogin: this.tokenLogin })),
    ];
    item.updatedAt = createdAt;

    return { body: item.labelNameList.map((name) => ({ name })) };
  }

  private static removeLabel(item: LocalIssue, labelName: string): Answer {
    if (item.labelNameList?.includes(labelName) !== true) {
      return { status: NOT_FOUND, body: { message: 'Label does not exist' } };
    }

    item.labelNameList = item.labelNameList.filter((name) => name !== labelName);
    item.updatedAt = formatNow();

    return { body: item.labelNameList.map((name) => ({ name })) };
  }

  private prepareRedirect(path: string): Answer | undefined {
    const oldName = path
      .replace(/\?.*$/u, '')
      .split('/')
      .slice(OWNER_INDEX, OWNER_INDEX + NAME_PART_COUNT)
      .join('/');
    const newName = this.newNameByOldName.get(oldName);

    return newName === undefined
      ? undefined
      : {
          status: MOVED,
          headers: { location: `${this.baseUrl}${path.replace(oldName, newName)}` },
          body: { message: 'Moved Permanently' },
        };
  }

  /** Like GitHub it finds a name in any letter case and answers with the right one. */
  private prepareRepository(requestedName: string): Answer {
    const [fullName, repository] =
      [...this.repositoryByName].find(
        ([name]) => name.toLowerCase() === requestedName.toLowerCase(),
      ) ?? [];

    return fullName === undefined
      ? NOT_FOUND_ANSWER
      : {
          body: {
            id: this.getId(fullName),
            full_name: fullName,
            archived: repository?.isArchived ?? false,
            permissions: repository?.permissions,
          },
        };
  }

  private prepareAnswer({ path }: RecordedRequest): Answer {
    const url = new URL(path, this.baseUrl);

    if (url.pathname === USER_PATH) {
      return { body: { login: this.tokenLogin } };
    }

    const requestedName = REPOSITORY_ROOT_PATH.exec(url.pathname)?.groups?.['fullName'];

    return (
      this.prepareRedirect(path) ??
      (requestedName === undefined
        ? this.prepareRepositoryPart(url)
        : this.prepareRepository(requestedName))
    );
  }

  private prepareRepositoryPart(url: URL): Answer {
    const { fullName = '', rest = '' } = REPOSITORY_PATH.exec(url.pathname)?.groups ?? {};
    const repository = this.repositoryByName.get(fullName);

    if (repository === undefined || (rest.startsWith('contents/') && repository.config === null)) {
      return NOT_FOUND_ANSWER;
    }

    if (rest === 'contents/afk.config.json') {
      return { body: prepareConfigFile(repository.config ?? DEFAULT_CONFIG) };
    }

    return (
      prepareSingleItem(repository, fullName, rest) ??
      this.preparePage(url, prepareEntryList(url, repository))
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

/** The only two writes of an approval, here for `owner/demo` #5. */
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

const checkIsApprovalWrite = (write: Omit<RecordedRequest, 'headers'>): boolean =>
  isDeepStrictEqual(write, ADDITION) || isDeepStrictEqual(write, REMOVAL);

/** After every test it checks that each write was exactly one of the two of `owner/demo` #5. */
export const useWritableGitHub = (): LocalGitHub =>
  useGitHub(({ writeList }) => {
    expect(writeList.filter((write) => !checkIsApprovalWrite(write))).toEqual([]);
  });

const COMMENT_PATH = /^\/repos\/owner\/demo\/issues\/[56]\/comments$/u;

const ISSUE_NUMBER = 6;

export const prepareCommentWrite = (body: string, number = ISSUE_NUMBER) => ({
  method: 'POST',
  path: `/repos/owner/demo/issues/${number}/comments`,
  body: JSON.stringify({ body }),
});

/** The other write of an answer, here for the issue `owner/demo` #6. */
export const RESUMPTION = {
  method: 'DELETE',
  path: '/repos/owner/demo/issues/6/labels/needs%20human',
  body: '',
};

const checkIsComment = ({ method, path, body = '' }: Omit<RecordedRequest, 'headers'>): boolean =>
  method === 'POST' &&
  COMMENT_PATH.test(path) &&
  isDeepStrictEqual(Object.keys(JSON.parse(body) as object), ['body']);

const checkIsAnswerWrite = (write: Omit<RecordedRequest, 'headers'>): boolean =>
  checkIsComment(write) || isDeepStrictEqual(write, RESUMPTION);

/**
 * After every test it checks that each write was a comment with nothing but a text on `owner/demo`
 * #5 or #6, or the removal of `needs human` from the issue #6.
 */
export const useAnswerableGitHub = (): LocalGitHub =>
  useGitHub(({ writeList }) => {
    expect(writeList.filter((write) => !checkIsAnswerWrite(write))).toEqual([]);
  });

/** For a test that has an approval of #5 and an answer. */
export const useDecidableGitHub = (): LocalGitHub =>
  useGitHub(({ writeList }) => {
    expect(
      writeList.filter((write) => !checkIsAnswerWrite(write) && !checkIsApprovalWrite(write)),
    ).toEqual([]);
  });

const CREATION_PATH = '/repos/owner/demo/issues';

export const prepareIssueWrite = (title: string, body: string) => ({
  method: 'POST',
  path: CREATION_PATH,
  body: JSON.stringify({ title, body }),
});

const checkIsCreation = ({ method, path, body = '' }: Omit<RecordedRequest, 'headers'>): boolean =>
  method === 'POST' &&
  path === CREATION_PATH &&
  isDeepStrictEqual(Object.keys(JSON.parse(body) as object), ['title', 'body']);

/**
 * After every test it checks that each write was the creation of an issue in `owner/demo` with a
 * title and a text and nothing else.
 */
export const useIssueGitHub = (): LocalGitHub =>
  useGitHub(({ writeList }) => {
    expect(writeList.filter((write) => !checkIsCreation(write))).toEqual([]);
  });
