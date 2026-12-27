import type { Page, Route } from '@playwright/test';
import type { ChildProcess } from 'node:child_process';

import { test as base, expect } from '@playwright/test';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import process from 'node:process';

import { API_ENVIRONMENT, API_PACKAGE_DIR, FIRST_OWN_API_PORT } from '../constants/environment';

interface OwnApiFixtures {
  /** The API of this test, for its page only. */
  ownApi: undefined;
}

const START_TIMEOUT = { timeout: 30_000 };
const OK = 200;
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

const startApi = (port: number): ChildProcess =>
  spawn(process.execPath, ['dist/main.js'], {
    cwd: API_PACKAGE_DIR,
    // It approves, so nothing in the environment may make it a live one.
    env: { ...process.env, ...API_ENVIRONMENT, DOCKET_GITHUB: 'fixture', PORT: `${port}` },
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

/**
 * An approval on the recorded data stays until the API ends, so in the shared one it would change
 * what every other test sees.
 */
export const test = base.extend<OwnApiFixtures>({
  ownApi: [
    async ({ page }, use, { parallelIndex }) => {
      const port = FIRST_OWN_API_PORT + parallelIndex;
      const origin = `http://127.0.0.1:${port}`;
      const api = startApi(port);

      try {
        await expect.poll(async () => fetchStatus(`${origin}/api/health`), START_TIMEOUT).toBe(OK);
        await forwardApi(page, origin);
        await use(undefined);
      } finally {
        // The page may still wait for an answer when the test ends.
        await page.unrouteAll({ behavior: 'wait' });
        await stopApi(api);
      }
    },
    { auto: true },
  ],
});
