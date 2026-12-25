import { REPOSITORY_FAILURE_CODE } from '@docket/config/src/repository/repository-failure-code';

import type { GitHubClient } from './github-client';
import type { AfkConfig, Issue, OpenPull, Pull } from './github-response.schema';
import type { StoredItem, StoredRepository } from './github.repository';
import type { RepositoryAnswers } from './stored-answer.schema';

import { checkIsPullOfIssue } from './check-is-pull-of-issue';
import { decodeAfkConfig } from './decode-afk-config';
import { GitHubError } from './github-error';
import {
  fileContentSchema,
  issueListSchema,
  openPullListSchema,
  pullListSchema,
} from './github-response.schema';
import { ItemReader } from './item-reader';
import { mapWithLimit } from './map-with-limit';
import { PageReader } from './page-reader';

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

type IssuePage = RepositoryAnswers['issuePageList'][number];

interface MergedPull {
  pull: Pull;
  mergedAt: Date;
}

interface ItemTask {
  number: number;
  /** Gives nothing when what is stored is still right. */
  fetchChangedItem: () => Promise<StoredItem | undefined>;
}

// Each item has at most two requests at a time.
const ITEMS_AT_A_TIME = 5;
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

const getUniqueList = <T extends { number: number }>(pageList: readonly { data: T[] }[]): T[] => [
  ...new Map(
    pageList.flatMap(({ data }) => data.map((entry) => [entry.number, entry] as const)),
  ).values(),
];

/** An ETag of a page without the texts of its issues would answer 304, and they would stay unknown. */
const removeEtagWithoutTexts = (page: IssuePage): IssuePage =>
  page.data.every(({ body }) => body !== undefined) ? page : { ...page, etag: null };

/** Reads one repository once. It stores nothing, so a failure in the middle changes nothing. */
export class RepositoryReader {
  private readonly options: RepositoryReaderOptions;

  private readonly path: string;

  private readonly firstFailure = new AbortController();

  private readonly pageReader: PageReader;

  constructor(options: RepositoryReaderOptions) {
    const { client, repository, signal } = options;
    this.options = options;
    this.path = `/repos/${repository.owner}/${repository.name}`;
    this.pageReader = new PageReader({
      client,
      signal: AbortSignal.any([signal, this.firstFailure.signal]),
    });
  }

  /** What is open is read before what is closed, so a merge in between is in one of them. */
  async read(): Promise<Reading> {
    const openPullPageList = await this.fetchOpenPullPageList();
    const issuePageList = await this.fetchIssuePageList();
    const { configAnswer, config } = await this.fetchConfig();
    const pullPageList = await this.fetchPullPageList();
    const answers = { pullPageList, openPullPageList, issuePageList, config: configAnswer };
    const taskList = this.prepareTaskList(answers, config);
    const changedItemList = await mapWithLimit({
      inputList: taskList,
      limit: ITEMS_AT_A_TIME,
      convert: async (task) => this.runTask(task),
    });

    return {
      answers,
      changedItemList: changedItemList.filter((item) => item !== undefined),
      numberList: taskList.map(({ number }) => number),
    };
  }

  private async runTask({ fetchChangedItem }: ItemTask): Promise<StoredItem | undefined> {
    try {
      return await fetchChangedItem();
    } catch (error) {
      this.firstFailure.abort();

      throw error;
    }
  }

  private prepareTaskList(answers: RepositoryAnswers, config: AfkConfig): ItemTask[] {
    const { stored, startedAt } = this.options;
    const closedNumberSet = new Set(
      answers.pullPageList.flatMap(({ data }) => data.map(({ number }) => number)),
    );
    const openPullList = getUniqueList(answers.openPullPageList).filter(
      ({ number }) => !closedNumberSet.has(number),
    );
    const issueList = getUniqueList(answers.issuePageList).filter(
      (issue) => issue.pull_request === undefined,
    );
    const itemReader = new ItemReader({
      pageReader: this.pageReader,
      path: this.path,
      storedItemList: stored.itemList,
      startedAt,
      config,
    });

    return [
      ...this.getMergedPullList(answers.pullPageList).map(({ pull, mergedAt }) => ({
        number: pull.number,
        fetchChangedItem: async () => itemReader.fetchMergedPull(pull, mergedAt),
      })),
      ...openPullList.map((openPull: OpenPull) => ({
        number: openPull.number,
        fetchChangedItem: async () => itemReader.fetchOpenPull(openPull),
      })),
      ...issueList.map((issue: Issue) => ({
        number: issue.number,
        fetchChangedItem: async () =>
          itemReader.fetchIssue(
            issue,
            openPullList.some((pull) => checkIsPullOfIssue({ pull, issue, config })),
          ),
      })),
    ];
  }

  private getMergedPullList(pullPageList: RepositoryAnswers['pullPageList']): MergedPull[] {
    return getUniqueList(pullPageList).flatMap((pull) => {
      const mergedAt = pull.merged_at === null ? undefined : new Date(pull.merged_at);

      return mergedAt !== undefined && mergedAt >= this.options.mergedSince
        ? [{ pull, mergedAt }]
        : [];
    });
  }

  /** The first request: here a 404 means that the token cannot see the repository. */
  private async fetchOpenPullPageList(): Promise<RepositoryAnswers['openPullPageList']> {
    return replaceFailure(
      this.pageReader.fetchPageList({
        path: `${this.path}/pulls?state=open&sort=created&direction=asc&`,
        schema: openPullListSchema,
        storedPageList: this.options.stored.answers?.openPullPageList,
      }),
      replaceMissingRepository,
    );
  }

  private async fetchIssuePageList(): Promise<RepositoryAnswers['issuePageList']> {
    return this.pageReader.fetchPageList({
      path: `${this.path}/issues?state=open&sort=created&direction=asc&`,
      schema: issueListSchema,
      storedPageList: this.options.stored.answers?.issuePageList.map((page) =>
        removeEtagWithoutTexts(page),
      ),
    });
  }

  private async fetchPullPageList(): Promise<RepositoryAnswers['pullPageList']> {
    const { stored, mergedSince } = this.options;

    return this.pageReader.fetchPageList({
      path: `${this.path}/pulls?state=closed&sort=updated&direction=desc&`,
      schema: pullListSchema,
      storedPageList: stored.answers?.pullPageList,
      checkIsLastPage: (page) => page.some((pull) => new Date(pull.updated_at) < mergedSince),
    });
  }

  private async fetchConfig(): Promise<{
    configAnswer: RepositoryAnswers['config'];
    config: AfkConfig;
  }> {
    const configAnswer = await replaceFailure(
      this.pageReader.fetchAnswer({
        path: `${this.path}/contents/afk.config.json`,
        schema: fileContentSchema,
        stored: this.options.stored.answers?.config,
      }),
      replaceConfigProblem,
    );
    const config = decodeAfkConfig(configAnswer.data);

    if (config === undefined) {
      throw new GitHubError({ code: REPOSITORY_FAILURE_CODE.ConfigNotReadable, status: FOUND });
    }

    return { configAnswer, config };
  }
}
