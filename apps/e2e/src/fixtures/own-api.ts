import type { Page, Route } from '@playwright/test';
import type { ChildProcess } from 'node:child_process';

import { test as base, expect } from '@playwright/test';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import process from 'node:process';
import { Client } from 'pg';

import {
  API_ENVIRONMENT,
  API_PACKAGE_DIR,
  FIRST_OWN_API_PORT,
  OWN_DATABASE_PREFIX,
} from '../constants/environment';

interface OwnApiFixtures {
  /** The API of this test, for its page only. */
  ownApi: undefined;
}

const START_TIMEOUT = { timeout: 30_000 };
const OK = 200;
const NO_CONTENT = 204;
const API_PATTERN = '**/api/**';
// Of the connection to the web app, which is not the one to the API.
const CONNECTION_HEADER_SET = new Set(['connection', 'content-length', 'host']);

const fetchStatus = async (url: string): Promise<number | undefined> => {
  try {
    const { status } = await fetch(url);

    return status;
  } catch {
    return undefined;
  }
};

const runSql = async (sql: string): Promise<void> => {
  const client = new Client({ connectionString: API_ENVIRONMENT.DATABASE_URL });
  await client.connect();

  try {
    await client.query(sql);
  } finally {
    await client.end();
  }
};

const dropDatabase = async (name: string): Promise<void> => {
  await runSql(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
};

/** An interrupted run can have left one with this name. */
const createDatabase = async (name: string): Promise<void> => {
  await dropDatabase(name);
  await runSql(`CREATE DATABASE ${name}`);
};

const getDatabaseUrl = (name: string): string => {
  const url = new URL(API_ENVIRONMENT.DATABASE_URL);
  url.pathname = name;

  return url.href;
};

/** It applies the migrations at its start. */
const startApi = (port: number, databaseName: string): ChildProcess =>
  spawn(process.execPath, ['dist/main.js'], {
    cwd: API_PACKAGE_DIR,
    // It approves, so nothing in the environment may make it a live one.
    env: {
      ...process.env,
      ...API_ENVIRONMENT,
      DATABASE_URL: getDatabaseUrl(databaseName),
      DOCKET_GITHUB: 'fixture',
      PORT: `${port}`,
    },
    stdio: 'ignore',
  });

/** Until its end, so that the next test finds the port free. */
const stopApi = async (api: ChildProcess): Promise<void> => {
  if (api.exitCode === null && api.signalCode === null) {
    const end = once(api, 'exit');
    api.kill();
    await end;
  }
};

const forward = async (route: Route, origin: string): Promise<void> => {
  const request = route.request();
  const { pathname, search } = new URL(request.url());
  const headerList = Object.entries(await request.allHeaders()).filter(
    ([name]) => !name.startsWith(':') && !CONNECTION_HEADER_SET.has(name),
  );
  const answer = await fetch(new URL(`${pathname}${search}`, origin), {
    method: request.method(),
    headers: headerList,
    body: request.postData(),
  });

  if (answer.status === NO_CONTENT) {
    await route.fulfill({ status: NO_CONTENT });

    return;
  }

  await route.fulfill({
    status: answer.status,
    contentType: answer.headers.get('content-type') ?? '',
    body: await answer.text(),
  });
};

const forwardApi = async (page: Page, origin: string): Promise<void> => {
  await page.route(API_PATTERN, async (route) => {
    await forward(route, origin);
  });
};

/** Starts an API with a database of its own, and gives its end. */
const openApi = async (parallelIndex: number) => {
  const port = FIRST_OWN_API_PORT + parallelIndex;
  const databaseName = `${OWN_DATABASE_PREFIX}${parallelIndex}`;
  await createDatabase(databaseName);
  const api = startApi(port, databaseName);

  return {
    origin: `http://127.0.0.1:${port}`,
    close: async (): Promise<void> => {
      await stopApi(api);
      await dropDatabase(databaseName);
    },
  };
};

/**
 * An approval on the recorded data stays until the API ends, and a mark stays in the database. In
 * the shared ones both would change what every other test sees.
 */
export const test = base.extend<OwnApiFixtures>({
  ownApi: [
    async ({ page }, use, { parallelIndex }) => {
      const { origin, close } = await openApi(parallelIndex);

      try {
        await expect.poll(async () => fetchStatus(`${origin}/api/health`), START_TIMEOUT).toBe(OK);
        await forwardApi(page, origin);
        await use(undefined);
      } finally {
        // The page may still wait for an answer when the test ends.
        await page.unrouteAll({ behavior: 'wait' });
        await close();
      }
    },
    { auto: true },
  ],
});
