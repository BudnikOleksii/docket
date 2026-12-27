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

import type { ItemResponseDto } from '../../src/modules/item/dtos/item-response.dto';
import type { MergedItemResponseDto } from '../../src/modules/item/dtos/merged-item-response.dto';
import type { OpenIssueResponseDto } from '../../src/modules/item/dtos/open-issue-response.dto';
import type { QueueResponseDto } from '../../src/modules/queue/dtos/queue-response.dto';

import { AppModule } from '../../src/app/app.module';
import { configureApplication } from '../../src/app/configure-application';
import { ENV } from '../../src/app/env.schema';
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

interface DecisionAnswer {
  status: number | undefined;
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
      headers: { ...headers, host },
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
    return this.write(`/api/items/${item}/approvals`, { headSha });
  }

  async comment({ item = 'owner/demo/6', ...fields }: CommentOptions): Promise<DecisionAnswer> {
    return this.write(`/api/items/${item}/comments`, fields);
  }

  private async write(path: string, fields: object): Promise<DecisionAnswer> {
    const { status, body } = await this.fetchPath({
      path,
      method: 'POST',
      headers: this.getWritingHeaders(),
      body: JSON.stringify(fields),
    });

    return { status, answer: JSON.parse(body) as unknown };
  }

  async fetchQueue(): Promise<QueueResponseDto> {
    const { status, body } = await this.fetchPath({ path: '/api/queue?timeZone=UTC' });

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
  configureApplication(app);
  await app.listen(0, LOOPBACK);

  return new LiveApp(app);
};

/** Recorded data with a real database. */
const startRecordedApp = async (databaseUrl: string): Promise<LiveApp> => {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(ENV)
    .useValue({ DOCKET_GITHUB: 'fixture', PORT: 0, DATABASE_URL: databaseUrl })
    .compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>();
  configureApplication(app);
  await app.listen(0, LOOPBACK);

  return new LiveApp(app, RECORDED_ORIGIN);
};

interface LiveAppContext {
  start: (options: LiveAppOptions) => Promise<LiveApp>;
  startRecorded: () => Promise<LiveApp>;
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
    await queryRows('truncate repository, decision cascade');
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
    startRecorded: async () => keepApp(await startRecordedApp(databaseUrl)),
  };
};
