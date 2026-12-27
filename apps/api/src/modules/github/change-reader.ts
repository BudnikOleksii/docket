import type { z } from 'zod';

import { REPOSITORY_FAILURE_CODE } from '@docket/config/src/repository/repository-failure-code';

import type { GitHubClient } from './github-client';
import type { AfkConfig, SinglePull } from './github-response.schema';
import type { GitHubRepository, StoredItem, StoredRepository } from './github.repository';

import { checkIsPaused } from './check-is-paused';
import { fetchConfig } from './config-reader';
import { GitHubError } from './github-error';
import { singlePullSchema } from './github-response.schema';
import { ItemReader } from './item-reader';
import { PageReader } from './page-reader';

export interface ChangeReaderOptions {
  client: GitHubClient;
  gitHubRepository: GitHubRepository;
  repository: { owner: string; name: string };
  number: number;
  /** Hears of every failure of GitHub before the caller does. It must not throw. */
  onFailure: (failure: GitHubError, repositoryId: number) => Promise<void>;
}

interface CreateItemReaderOptions {
  config: AfkConfig;
  startedAt: Date;
  storedItem: StoredItem | undefined;
}

const NOT_FOUND = 404;
// An issue that was deleted.
const GONE = 410;
const NO_ITEM_STATUS_SET: ReadonlySet<number | undefined> = new Set([NOT_FOUND, GONE]);
// So every part of a stored item is asked for again, with its ETag.
export const NEVER = new Date(0);

/** What an approval and an answer read and keep, for one item during one change. */
export class ChangeReader {
  private readonly options: ChangeReaderOptions;

  private readonly path: string;

  private readonly pageReader: PageReader;

  private stored: StoredRepository | undefined = undefined;

  constructor(options: ChangeReaderOptions) {
    const { client, repository } = options;
    this.options = options;
    this.path = `/repos/${repository.owner}/${repository.name}`;
    // Nothing stops a change in the middle: the shutdown waits for it.
    this.pageReader = new PageReader({ client, signal: new AbortController().signal });
  }

  /** Once for a change. Throws during a limit, before anything is sent. */
  async findStored(): Promise<StoredRepository> {
    if (this.stored === undefined) {
      const { gitHubRepository, repository } = this.options;
      const stored = await gitHubRepository.findOrCreate(repository);

      if (checkIsPaused(stored, new Date())) {
        throw new GitHubError({ code: REPOSITORY_FAILURE_CODE.LimitReached });
      }

      this.stored = stored;
    }

    return this.stored;
  }

  async findStoredItem(): Promise<StoredItem | undefined> {
    const { itemList } = await this.findStored();

    return itemList.find(({ number }) => number === this.options.number);
  }

  async ask<T>(request: () => Promise<T>): Promise<T> {
    try {
      return await request();
    } catch (error) {
      if (error instanceof GitHubError && this.stored !== undefined) {
        await this.options.onFailure(error, this.stored.id);
      }

      throw error;
    }
  }

  async fetchPull(): Promise<SinglePull | undefined> {
    return this.fetchItem('pulls', singlePullSchema);
  }

  async fetchConfig(): Promise<AfkConfig> {
    const { answers } = await this.findStored();
    const { config } = await fetchConfig({
      pageReader: this.pageReader,
      path: this.path,
      stored: answers?.config,
    });

    return config;
  }

  createItemReader({ config, startedAt, storedItem }: CreateItemReaderOptions): ItemReader {
    return new ItemReader({
      pageReader: this.pageReader,
      path: this.path,
      storedItemList: storedItem === undefined ? [] : [{ ...storedItem, readAt: NEVER }],
      startedAt,
      config,
    });
  }

  async store(item: StoredItem): Promise<void> {
    const { id } = await this.findStored();
    await this.options.gitHubRepository.saveItem(id, item);
  }

  /** Gives nothing when there is no such item. */
  async fetchItem<T>(kind: 'issues' | 'pulls', schema: z.ZodType<T>): Promise<T | undefined> {
    try {
      const { data } = await this.pageReader.fetchAnswer({
        path: `${this.path}/${kind}/${this.options.number}`,
        schema,
        stored: undefined,
      });

      return data;
    } catch (error) {
      if (error instanceof GitHubError && NO_ITEM_STATUS_SET.has(error.status)) {
        return undefined;
      }

      throw error;
    }
  }
}
