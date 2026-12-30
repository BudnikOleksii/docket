import type { Locator, Page, Route } from '@playwright/test';

import { expect, test } from '@playwright/test';

import { RECORDED_NOW, RECORDED_TIME_ZONE } from '../constants/queue-page';
import {
  ANSWER_DELAY_MS,
  CONNECTION,
  EMPTY_QUEUE,
  NEW_REPOSITORY,
  NO_REPOSITORY_LIST,
} from '../constants/repository-answers';
import {
  CONNECTION_API_PATTERN,
  REPOSITORIES_API_PATTERN,
  SETTINGS_PATH,
} from '../constants/settings-page';

const QUEUE_API_PATTERN = '**/api/queue?*';
const REMOVAL_API_PATTERN = '**/api/repositories/owner/demo';
const NAME = 'owner/demo';
const ENTRY = `${NAME}Read 2 minutes agoRemove`;
const REMOVE_NAME = `Remove ${NAME}`;
const NO_CONTENT = 204;

const wait = async (): Promise<void> => {
  await new Promise((resolve) => {
    setTimeout(resolve, ANSWER_DELAY_MS);
  });
};

/** An API in live mode with its own list. The recorded API of the suite cannot change one. */
const playLiveApi = async (page: Page, repositoryList: object[]): Promise<void> => {
  let currentList = repositoryList;

  await page.route(QUEUE_API_PATTERN, async (route) =>
    route.fulfill({ json: { ...EMPTY_QUEUE, repositoryList: currentList } }),
  );
  await page.route(CONNECTION_API_PATTERN, async (route) => route.fulfill({ json: CONNECTION }));
  await page.route(REPOSITORIES_API_PATTERN, async (route: Route) => {
    if (route.request().method() === 'GET') {
      await route.fulfill({ json: { ...NO_REPOSITORY_LIST, repositoryList: currentList } });

      return;
    }

    await wait();
    currentList = [NEW_REPOSITORY];
    await route.fulfill({ json: NEW_REPOSITORY });
  });
  await page.route(REMOVAL_API_PATTERN, async (route) => {
    await wait();
    currentList = [];
    await route.fulfill({ status: NO_CONTENT });
  });
};

test.use({ locale: 'en-US', timezoneId: RECORDED_TIME_ZONE });

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(RECORDED_NOW);
});

/** By the link of an empty queue, without a new load of the app. */
const openSettingsFromQueue = async (page: Page): Promise<void> => {
  await page.goto('/');
  await expect(page.getByRole('heading')).toHaveText(['No repository yet']);
  page.on('load', () => {
    throw new Error('the app was loaded again');
  });
  await page.getByRole('link', { name: 'Add a repository' }).click();
  await expect(page).toHaveURL(SETTINGS_PATH);
};

const expectQueueWithRepository = async (page: Page): Promise<void> => {
  await page.getByRole('navigation').getByRole('link', { name: 'Queue', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Nothing waits for you');
};

const askToRemove = async (page: Page): Promise<Locator> => {
  await page.getByRole('button', { name: REMOVE_NAME }).click();
  const dialog = page.getByRole('dialog', { name: 'Remove a repository' });
  await expect(dialog).toContainText('Nothing changes on GitHub.');
  await expect(dialog.getByRole('button', { name: 'Remove' })).toBeFocused();

  return dialog;
};

test('leads from an empty queue to the settings, where a repository is added', async ({ page }) => {
  await playLiveApi(page, []);
  await openSettingsFromQueue(page);
  const field = page.getByRole('textbox', { name: 'Add a repository' });
  await field.fill(NAME);
  await field.press('Enter');

  await expect(page.getByRole('status')).toHaveText(
    'Docket reads owner/demo now. This can take a minute.',
  );
  await expect(page.getByRole('main').getByRole('listitem')).toHaveText([ENTRY]);
  await expect(field).toHaveValue('');
  await expect(field).toBeFocused();

  await expectQueueWithRepository(page);
});

test('gives the focus back when a removal is cancelled with Escape', async ({ page }) => {
  await playLiveApi(page, [NEW_REPOSITORY]);
  await page.goto(SETTINGS_PATH);
  const dialog = await askToRemove(page);
  await page.keyboard.press('Escape');

  await expect(dialog).toBeHidden();
  await expect(page.getByRole('button', { name: REMOVE_NAME })).toBeFocused();
});

test('removes a repository and moves the focus to the heading', async ({ page }) => {
  await playLiveApi(page, [NEW_REPOSITORY]);
  await page.goto(SETTINGS_PATH);
  const dialog = await askToRemove(page);
  await dialog.getByRole('button', { name: 'Remove' }).click();

  await expect(page.getByRole('button', { name: `Removing… ${NAME}` })).toBeFocused();
  await expect(page.getByText('Docket reads no repository yet.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Repositories' })).toBeFocused();
});
