import type { z } from 'zod';

import type { GitHubClient } from './github-client';
import type { StoredAnswer } from './stored-answer.schema';

interface PageReaderOptions {
  client: GitHubClient;
  signal: AbortSignal;
}

interface FetchAnswerOptions<T> {
  path: string;
  schema: z.ZodType<T>;
  stored: StoredAnswer<T> | null | undefined;
}

interface FetchPageListOptions<T> {
  path: string;
  schema: z.ZodType<T[]>;
  storedPageList: readonly StoredAnswer<T[]>[] | null | undefined;
  checkIsLastPage?: (page: T[], pageNumber: number) => boolean;
}

const PAGE_SIZE = 100;
const FIRST_PAGE = 1;

export class PageReader {
  private readonly options: PageReaderOptions;

  constructor(options: PageReaderOptions) {
    this.options = options;
  }

  async fetchAnswer<T>({ path, schema, stored }: FetchAnswerOptions<T>): Promise<StoredAnswer<T>> {
    const { client, signal } = this.options;

    return client.fetchAnswer({ path, schema, stored: stored ?? undefined, signal });
  }

  async fetchPageList<T>(
    options: FetchPageListOptions<T>,
    pageNumber: number = FIRST_PAGE,
  ): Promise<StoredAnswer<T[]>[]> {
    const { path, schema, storedPageList, checkIsLastPage } = options;
    const page = await this.fetchAnswer({
      path: `${path}per_page=${PAGE_SIZE}&page=${pageNumber}`,
      schema,
      stored: storedPageList?.[pageNumber - FIRST_PAGE],
    });
    const { data, hasNextPage } = page;
    // A full page that got a successor still answers 304, so its stored link says nothing.
    const canHaveNextPage = data.length >= PAGE_SIZE || (hasNextPage && data.length > 0);

    return canHaveNextPage && checkIsLastPage?.(data, pageNumber) !== true
      ? [page, ...(await this.fetchPageList(options, pageNumber + 1))]
      : [page];
  }
}
