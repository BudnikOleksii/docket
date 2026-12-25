import type { z } from 'zod';

import { REPOSITORY_FAILURE_CODE } from '@docket/config/src/repository/repository-failure-code';

import type { GitHubClient } from './github-client';
import type { Pull } from './github-response.schema';
import type { StoredItem, StoredRepository } from './github.repository';
import type { RepositoryAnswers, StoredAnswer } from './stored-answer.schema';

import { decodeAfkConfig } from './decode-afk-config';
import { GitHubError } from './github-error';
import {
  commentListSchema,
  fileContentSchema,
  fileListSchema,
  pullListSchema,
} from './github-response.schema';
import { mapWithLimit } from './map-with-limit';

interface RepositoryReaderOptions {
  client: GitHubClient;
  repository: { owner: string; name: string };
  stored: StoredRepository;
  mergedSince: Date;
  startedAt: Date;
  signal: AbortSignal;
}

interface Reading {
  answers: RepositoryAnswers;
  changedItemList: StoredItem[];
  numberList: number[];
}

interface FetchPageListOptions<T> {
  path: string;
  schema: z.ZodType<T[]>;
  storedPageList: readonly StoredAnswer<T[]>[] | undefined;
  checkIsLastPage?: (page: T[], pageNumber: number) => boolean;
}

interface MergedPull {
  pull: Pull;
  mergedAt: Date;
}

const PAGE_SIZE = 100;
const FIRST_PAGE = 1;
// GitHub gives at most 3000 files of a pull request.
const LAST_FILE_PAGE = 30;
// Each pull request has one request for its files and one for its comments at a time.
const PULLS_AT_A_TIME = 5;
// `updated_at` has whole seconds, so a comment of the same second would be lost without a margin.
const SETTLED_AFTER_MS = 60_000;
const FOUND = 200;
const NOT_FOUND = 404;

const replaceFailure = async <T>(
  answer: Promise<T>,
  replace: (failure: GitHubError) => GitHubError,
): Promise<T> => {
  try {
    return await answer;
  } catch (error) {
    throw error instanceof GitHubError ? replace(error) : error;
  }
};

const replaceMissingRepository = (failure: GitHubError): GitHubError =>
  failure.status === NOT_FOUND
    ? new GitHubError({ code: REPOSITORY_FAILURE_CODE.AccessDenied, status: NOT_FOUND })
    : failure;

const replaceConfigProblem = (failure: GitHubError): GitHubError =>
  failure.code === REPOSITORY_FAILURE_CODE.AnswerNotReadable &&
  (failure.status === FOUND || failure.status === NOT_FOUND)
    ? new GitHubError({ code: REPOSITORY_FAILURE_CODE.ConfigNotReadable, status: failure.status })
    : failure;

const checkIsUnchanged = (item: StoredItem | undefined, pull: Pull): boolean => {
  const updatedTime = Date.parse(pull.updated_at);

  return (
    item !== undefined &&
    item.updatedAt.getTime() === updatedTime &&
    item.readAt.getTime() >= updatedTime + SETTLED_AFTER_MS
  );
};

/** Reads one repository once. It stores nothing, so a failure in the middle changes nothing. */
export class RepositoryReader {
  private readonly options: RepositoryReaderOptions;

  private readonly path: string;

  private readonly storedItemByNumber: ReadonlyMap<number, StoredItem>;

  private readonly firstFailure = new AbortController();

  constructor(options: RepositoryReaderOptions) {
    const { repository, stored } = options;
    this.options = options;
    this.path = `/repos/${repository.owner}/${repository.name}`;
    this.storedItemByNumber = new Map(stored.itemList.map((item) => [item.number, item]));
  }

  async read(): Promise<Reading> {
    const pullPageList = await this.fetchPullPageList();
    const config = await this.fetchConfig();
    const mergedPullList = this.getMergedPullList(pullPageList);

    return {
      answers: { pullPageList, config },
      changedItemList: await mapWithLimit({
        inputList: mergedPullList.filter(
          ({ pull }) => !checkIsUnchanged(this.storedItemByNumber.get(pull.number), pull),
        ),
        limit: PULLS_AT_A_TIME,
        convert: async (mergedPull) => this.fetchItem(mergedPull),
      }),
      numberList: mergedPullList.map(({ pull }) => pull.number),
    };
  }

  private getMergedPullList(pullPageList: RepositoryAnswers['pullPageList']): MergedPull[] {
    const pullByNumber = new Map(
      pullPageList.flatMap(({ data }) => data.map((pull) => [pull.number, pull] as const)),
    );

    return [...pullByNumber.values()].flatMap((pull) => {
      const mergedAt = pull.merged_at === null ? undefined : new Date(pull.merged_at);

      return mergedAt !== undefined && mergedAt >= this.options.mergedSince
        ? [{ pull, mergedAt }]
        : [];
    });
  }

  private async fetchPullPageList(): Promise<RepositoryAnswers['pullPageList']> {
    const { stored, mergedSince } = this.options;

    return replaceFailure(
      this.fetchPageList({
        path: `${this.path}/pulls?state=closed&sort=updated&direction=desc&`,
        schema: pullListSchema,
        storedPageList: stored.answers?.pullPageList,
        checkIsLastPage: (page) => page.some((pull) => new Date(pull.updated_at) < mergedSince),
      }),
      replaceMissingRepository,
    );
  }

  private async fetchConfig(): Promise<RepositoryAnswers['config']> {
    const { client, stored, signal } = this.options;
    const config = await replaceFailure(
      client.fetchAnswer({
        path: `${this.path}/contents/afk.config.json`,
        schema: fileContentSchema,
        stored: stored.answers?.config,
        signal,
      }),
      replaceConfigProblem,
    );

    if (decodeAfkConfig(config.data) === undefined) {
      throw new GitHubError({ code: REPOSITORY_FAILURE_CODE.ConfigNotReadable, status: FOUND });
    }

    return config;
  }

  private async fetchItem({ pull, mergedAt }: MergedPull): Promise<StoredItem> {
    const storedAnswers = this.storedItemByNumber.get(pull.number)?.answers;

    try {
      const [filePageList, commentPageList] = await Promise.all([
        this.fetchPageList({
          path: `${this.path}/pulls/${pull.number}/files?`,
          schema: fileListSchema,
          storedPageList: storedAnswers?.filePageList,
          checkIsLastPage: (_page, pageNumber) => pageNumber === LAST_FILE_PAGE,
        }),
        this.fetchPageList({
          path: `${this.path}/issues/${pull.number}/comments?`,
          schema: commentListSchema,
          storedPageList: storedAnswers?.commentPageList,
        }),
      ]);

      return {
        number: pull.number,
        headSha: pull.head.sha,
        updatedAt: new Date(pull.updated_at),
        mergedAt,
        readAt: this.options.startedAt,
        answers: { pull, filePageList, commentPageList },
      };
    } catch (error) {
      this.firstFailure.abort();

      throw error;
    }
  }

  private async fetchPageList<T>(
    options: FetchPageListOptions<T>,
    pageNumber: number = FIRST_PAGE,
  ): Promise<StoredAnswer<T[]>[]> {
    const { path, schema, storedPageList, checkIsLastPage } = options;
    const page = await this.options.client.fetchAnswer({
      path: `${path}per_page=${PAGE_SIZE}&page=${pageNumber}`,
      schema,
      stored: storedPageList?.[pageNumber - FIRST_PAGE],
      signal: AbortSignal.any([this.options.signal, this.firstFailure.signal]),
    });
    const { data, hasNextPage } = page;
    // A full page that got a successor still answers 304, so its stored link says nothing.
    const canHaveNextPage = data.length >= PAGE_SIZE || (hasNextPage && data.length > 0);

    return canHaveNextPage && checkIsLastPage?.(data, pageNumber) !== true
      ? [page, ...(await this.fetchPageList(options, pageNumber + 1))]
      : [page];
  }
}
