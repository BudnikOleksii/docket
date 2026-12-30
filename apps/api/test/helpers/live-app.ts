import type { INestApplication, LoggerService } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { IncomingHttpHeaders } from 'node:http';
import type { StartedTestContainer } from 'testcontainers';

import { Test } from '@nestjs/testing';
import { once } from 'node:events';
import { request } from 'node:http';
import { resolve } from 'node:path';
import { text } from 'node:stream/consumers';
import { Pool } from 'pg';
import { afterAll, afterEach, beforeAll, beforeEach } from 'vitest';

import type { ConnectionResponseDto } from '../../src/modules/connection/dtos/connection-response.dto';
import type { ItemResponseDto } from '../../src/modules/item/dtos/item-response.dto';
import type { MergedItemResponseDto } from '../../src/modules/item/dtos/merged-item-response.dto';
import type { OpenIssueResponseDto } from '../../src/modules/item/dtos/open-issue-response.dto';
import type { QueueResponseDto } from '../../src/modules/queue/dtos/queue-response.dto';
import type { RepositoryListResponseDto } from '../../src/modules/repository/dtos/repository-list-response.dto';

import { AppModule } from '../../src/app/app.module';
import { ENV } from '../../src/app/env.schema';
import { startApplication } from '../../src/app/start-application';
import { runMigrations } from '../../src/database/run-migrations';
import { GITHUB_OPTIONS } from '../../src/modules/github/github-options';
import {
  CONTAINER_START_TIMEOUT_MS,
  getDatabaseUrl,
  startPostgresContainer,
} from './postgres-container';

export const TOKEN = 'github_pat_known';

export const MIGRATIONS_FOLDER = resolve(process.cwd(), 'src/database/migrations');

const LOOPBACK = '127.0.0.1';
const LIVE_HOST = '127.0.0.1:4100';
const LIVE_ORIGIN = `http://${LIVE_HOST}`;
const RECORDED_ORIGIN = 'http://localhost:4000';
const OK = 200;
const REQUEST_TIMEOUT_MS = 2000;
const MAX_WAIT_MS = 8000;

interface LiveAppOptions {
  gitHubUrl: string;
  repositoryNameList?: string[];
  requestTimeoutMs?: number;
  maxWaitMs?: number;
  logger?: LoggerService;
}

interface FetchPathOptions {
  path: string;
  host?: string;
  method?: string;
  headers?: Record<string, string>;
  body?: string;
}

interface ApproveOptions {
  /** `owner/repo/number` */
  item?: string;
  headSha?: string;
}

interface CommentOptions {
  /** `owner/repo/number` */
  item?: string;
  body?: unknown;
  resume?: unknown;
}

interface IssueOptions {
  /** `owner/repo/number` */
  item?: string;
  itemKey?: unknown;
  title?: unknown;
  body?: unknown;
  /** Instead of the ones of the web app. */
  headers?: Record<string, string>;
}

interface SeenOptions {
  /** `owner/repo/number` */
  item?: string;
  itemKey?: string;
  /** Instead of the ones of the web app. */
  headers?: Record<string, string>;
}

interface WriteOptions {
  path: string;
  method: string;
  fields: object;
  headers?: Record<string, string> | undefined;
}

interface DecisionAnswer {
  status: number | undefined;
  /** Undefined for an answer without a body. */
  answer: unknown;
}

interface PathAnswer {
  status: number | undefined;
  contentType: string | undefined;
  headers: IncomingHttpHeaders;
  body: string;
}

export class LiveApp {
  private closed: Promise<void> | undefined = undefined;

  constructor(
    private readonly app: INestApplication,
    private readonly origin = LIVE_ORIGIN,
  ) {}

  async fetchPath({
    path,
    host = LIVE_HOST,
    method = 'GET',
    headers = {},
    body = '',
  }: FetchPathOptions): Promise<PathAnswer> {
    const sent = request(`${await this.app.getUrl()}${path}`, {
      method,
      // Node sends the body of a DELETE without its length.
      headers: { ...headers, host, 'content-length': `${Buffer.byteLength(body)}` },
      agent: false,
    });
    sent.end(body);
    const [response] = await once(sent, 'response');

    return {
      status: response.statusCode,
      contentType: response.headers['content-type'],
      headers: response.headers,
      body: await text(response),
    };
  }

  /** What the web app has to send with a request that writes. */
  getWritingHeaders(): Record<string, string> {
    return {
      'content-type': 'application/json',
      'x-docket-request': '1',
      origin: this.origin,
    };
  }

  async approve({ item = 'owner/demo/5', headSha }: ApproveOptions): Promise<DecisionAnswer> {
    return this.write({
      path: `/api/items/${item}/approvals`,
      method: 'POST',
      fields: { headSha },
    });
  }

  async comment({ item = 'owner/demo/6', ...fields }: CommentOptions): Promise<DecisionAnswer> {
    return this.write({ path: `/api/items/${item}/comments`, method: 'POST', fields });
  }

  /** From the whole row, unless `itemKey` says something else; `undefined` leaves a field out. */
  async createIssue({
    item = 'owner/demo/1',
    headers,
    ...fields
  }: IssueOptions = {}): Promise<DecisionAnswer> {
    return this.write({
      path: `/api/items/${item}/issues`,
      method: 'POST',
      fields: { itemKey: 'row', title: 'Fix it', body: 'Broken.', ...fields },
      headers,
    });
  }

  async markSeen(options: SeenOptions): Promise<DecisionAnswer> {
    return this.changeSeen('PUT', options);
  }

  async unmarkSeen(options: SeenOptions): Promise<DecisionAnswer> {
    return this.changeSeen('DELETE', options);
  }

  async fetchRepositoryList(): Promise<RepositoryListResponseDto> {
    const { status, body } = await this.fetchPath({ path: '/api/repositories' });

    if (status !== OK) {
      throw new Error(`The list of repositories answered ${status}: ${body}`);
    }

    return JSON.parse(body) as RepositoryListResponseDto;
  }

  async fetchConnection(): Promise<ConnectionResponseDto> {
    const { status, body } = await this.fetchPath({ path: '/api/connection' });

    if (status !== OK) {
      throw new Error(`The connection answered ${status}: ${body}`);
    }

    return JSON.parse(body) as ConnectionResponseDto;
  }

  async addRepository(
    repository: unknown,
    headers?: Record<string, string>,
  ): Promise<DecisionAnswer> {
    return this.write({
      path: '/api/repositories',
      method: 'POST',
      fields: { repository },
      headers,
    });
  }

  /** `owner/name` */
  async removeRepository(
    repository: string,
    headers?: Record<string, string>,
  ): Promise<DecisionAnswer> {
    return this.write({
      path: `/api/repositories/${repository}`,
      method: 'DELETE',
      fields: {},
      headers,
    });
  }

  private async changeSeen(
    method: string,
    { item = 'owner/demo/1', itemKey = 'row', headers }: SeenOptions,
  ): Promise<DecisionAnswer> {
    return this.write({ path: `/api/items/${item}/seen/${itemKey}`, method, fields: {}, headers });
  }

  private async write({
    path,
    method,
    fields,
    headers = this.getWritingHeaders(),
  }: WriteOptions): Promise<DecisionAnswer> {
    const { status, body } = await this.fetchPath({
      path,
      method,
      headers,
      body: JSON.stringify(fields),
    });

    return { status, answer: body === '' ? undefined : (JSON.parse(body) as unknown) };
  }

  async fetchQueue(timeZone = 'UTC'): Promise<QueueResponseDto> {
    const { status, body } = await this.fetchPath({ path: `/api/queue?timeZone=${timeZone}` });

    if (status !== OK) {
      throw new Error(`The queue answered ${status}: ${body}`);
    }

    return JSON.parse(body) as QueueResponseDto;
  }

  /** The status and the body, because a 404 is an answer of this route. */
  async fetchItem(path: string): Promise<{ status: number | undefined; item: ItemResponseDto }> {
    const { status, body } = await this.fetchPath({ path: `/api/items/${path}` });

    return { status, item: JSON.parse(body) as ItemResponseDto };
  }

  async fetchMergedItem(
    path: string,
  ): Promise<{ status: number | undefined; item: MergedItemResponseDto }> {
    const { status, body } = await this.fetchPath({ path: `/api/items/${path}` });

    return { status, item: JSON.parse(body) as MergedItemResponseDto };
  }

  async fetchIssue(
    path: string,
  ): Promise<{ status: number | undefined; item: OpenIssueResponseDto }> {
    const { status, body } = await this.fetchPath({ path: `/api/items/${path}` });

    return { status, item: JSON.parse(body) as OpenIssueResponseDto };
  }

  async close(): Promise<void> {
    this.closed ??= this.app.close();
    await this.closed;
  }
}

const startLiveApp = async ({
  gitHubUrl,
  databaseUrl,
  repositoryNameList = ['demo'],
  requestTimeoutMs = REQUEST_TIMEOUT_MS,
  maxWaitMs = MAX_WAIT_MS,
  logger,
}: LiveAppOptions & { databaseUrl: string }): Promise<LiveApp> => {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(ENV)
    .useValue({
      DOCKET_GITHUB: 'live',
      DATABASE_URL: databaseUrl,
      DOCKET_GITHUB_TOKEN: TOKEN,
      DOCKET_REPOSITORIES: repositoryNameList.map((name) => ({ owner: 'owner', name })),
      DOCKET_LISTEN_HOST: LOOPBACK,
    })
    .overrideProvider(GITHUB_OPTIONS)
    .useValue({ baseUrl: gitHubUrl, requestTimeoutMs, maxWaitMs })
    .compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>(
    logger === undefined ? {} : { logger },
  );
  await startApplication(app, { host: LOOPBACK, port: 0 });

  return new LiveApp(app);
};

/** Recorded data with a real database. */
const startRecordedApp = async (databaseUrl: string): Promise<LiveApp> => {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(ENV)
    .useValue({ DOCKET_GITHUB: 'fixture', PORT: 0, DATABASE_URL: databaseUrl })
    .compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>();
  await startApplication(app, { host: LOOPBACK, port: 0 });

  return new LiveApp(app, RECORDED_ORIGIN);
};

interface LiveAppContext {
  start: (options: LiveAppOptions) => Promise<LiveApp>;
  /** With another address the database is not the one of the file. */
  startRecorded: (otherDatabaseUrl?: string) => Promise<LiveApp>;
  queryRows: (query: string) => Promise<unknown[]>;
  getDatabaseUrl: () => string;
}

/** One migrated database for the file, empty before every test; the applications close by themselves. */
export const useLiveApp = (): LiveAppContext => {
  let container: StartedTestContainer | undefined = undefined;
  let databaseUrl = '';
  let appList: LiveApp[] = [];

  const keepApp = (app: LiveApp): LiveApp => {
    appList.push(app);

    return app;
  };

  const queryRows = async (query: string): Promise<unknown[]> => {
    const pool = new Pool({ connectionString: databaseUrl });

    try {
      const { rows } = await pool.query(query);

      return rows;
    } finally {
      await pool.end();
    }
  };

  beforeAll(async () => {
    container = await startPostgresContainer();
    databaseUrl = getDatabaseUrl(container);
    await runMigrations({ databaseUrl, migrationsFolder: MIGRATIONS_FOLDER });
  }, CONTAINER_START_TIMEOUT_MS);

  beforeEach(async () => {
    await queryRows(
      'truncate repository, repository_import, decision, seen_mark, created_issue cascade',
    );
  });

  afterEach(async () => {
    await Promise.all(appList.map(async (app) => app.close()));
    appList = [];
  });

  afterAll(async () => {
    await container?.stop();
  });

  return {
    getDatabaseUrl: () => databaseUrl,
    queryRows,
    start: async (options) => keepApp(await startLiveApp({ ...options, databaseUrl })),
    startRecorded: async (otherDatabaseUrl) =>
      keepApp(await startRecordedApp(otherDatabaseUrl ?? databaseUrl)),
  };
};
