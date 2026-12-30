import type { Locator, Page } from '@playwright/test';

import { expect, test } from '@playwright/test';

import { ITEM_PATH } from '../constants/item-page';
import { RECORDED_NOW, RECORDED_TIME_ZONE } from '../constants/queue-page';
import {
  REPOSITORIES_API_PATTERN,
  SETTINGS_LANGUAGE_LIST,
  SETTINGS_PATH,
} from '../constants/settings-page';

const REPOSITORY = 'owner/supertool';
const QUEUE_PATH = '/';
const LOW_WINDOW = { width: 1440, height: 400 };
const QUIET_LINE_NAME = '2 quiet merges';
const QUIET_TITLE = 'docs(sdd): add stories 15 to 19 to the pilot backlog';
const TOP = 0;
const NONE = 0;
const AFTER_TIME_LIMIT = { timeout: 15_000 };

const getScroll = async (page: Page): Promise<number> => page.evaluate(() => window.scrollY);

const getBarLink = (page: Page, name: string): Locator =>
  page.getByRole('navigation').getByRole('link', { name, exact: true });

const getMarkedLink = (page: Page): Locator =>
  page.getByRole('navigation').locator('[aria-current]');

const expectMarked = async (page: Page, name: string, value: string): Promise<void> => {
  await expect(getMarkedLink(page)).toHaveText([name]);
  await expect(getMarkedLink(page)).toHaveAttribute('aria-current', value);
};

const expectQueue = async (page: Page): Promise<void> => {
  await expect(page).toHaveURL(QUEUE_PATH);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('2 wait for you');
  await expectMarked(page, 'Queue', 'page');
};

const expectSettings = async (page: Page): Promise<void> => {
  await expect(page).toHaveURL(SETTINGS_PATH);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Settings');
  await expectMarked(page, 'Settings', 'page');
};

const getQuietLine = (page: Page): Locator => page.getByRole('button', { name: QUIET_LINE_NAME });

const getQuietLink = (page: Page): Locator => page.getByRole('link', { name: QUIET_TITLE });

/** Gives the place of the queue in the window. */
const openScrolledQuietLine = async (page: Page): Promise<number> => {
  await page.setViewportSize(LOW_WINDOW);
  await page.goto(QUEUE_PATH);
  await getQuietLine(page).click();
  await getQuietLink(page).scrollIntoViewIfNeeded();
  const scroll = await getScroll(page);

  expect(scroll).toBeGreaterThan(TOP);

  return scroll;
};

test.use({ locale: 'en-US', timezoneId: RECORDED_TIME_ZONE });

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(RECORDED_NOW);
});

test('leads from the queue to the recorded repository and back', async ({ page }) => {
  await page.goto(QUEUE_PATH);
  await expectQueue(page);

  await getBarLink(page, 'Settings').click();

  await expectSettings(page);
  await expect(page).toHaveTitle('Docket: settings');
  await expect(page.getByRole('main').getByRole('listitem')).toHaveText([
    `${REPOSITORY}Read 2 minutes ago`,
  ]);
  await expect(page.getByRole('main')).toContainText('This is demo data');

  await getBarLink(page, 'Queue').click();

  await expectQueue(page);
  await expect(page).toHaveTitle('Docket: attention queue');
});

test('leaves the queue as it was', async ({ page }) => {
  const scroll = await openScrolledQuietLine(page);

  await getBarLink(page, 'Settings').click();
  await expectSettings(page);
  await expect.poll(async () => getScroll(page)).toBe(TOP);
  await getBarLink(page, 'Queue').click();

  await expect(getQuietLine(page)).toHaveAttribute('aria-expanded', 'true');
  await expect(getQuietLink(page)).toBeVisible();
  await expect.poll(async () => getScroll(page)).toBe(scroll);
});

test('the page of #229 belongs to the queue and leads to both screens', async ({ page }) => {
  await page.goto(ITEM_PATH);
  await expectMarked(page, 'Queue', 'true');

  await getBarLink(page, 'Settings').click();
  await expectSettings(page);

  await page.goBack();
  await expect(page).toHaveURL(ITEM_PATH);
  await expectMarked(page, 'Queue', 'true');

  await getBarLink(page, 'Queue').click();
  await expectQueue(page);
});

test('says that the API does not answer when the first request stays open', async ({ page }) => {
  await page.route(REPOSITORIES_API_PATTERN, () => undefined);
  await page.goto(SETTINGS_PATH);

  await expect(page.getByRole('status', { name: 'Loading the repositories' })).toBeVisible();
  await expect(page.getByRole('alert')).toContainText('The API does not answer.', AFTER_TIME_LIMIT);
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
});

SETTINGS_LANGUAGE_LIST.forEach(
  ({
    code,
    locale,
    title,
    documentTitle,
    queueLink,
    demoNote,
    liveModeNote,
    connectionNote,
    readAt,
  }) => {
    test.describe(`a browser in ${locale}`, () => {
      test.use({ locale });

      test('opens the settings by their address in its language', async ({ page }) => {
        await page.goto(SETTINGS_PATH);

        await expect(page).toHaveTitle(documentTitle);
        await expect(page.locator('html')).toHaveAttribute('lang', code);
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
        await expect(page.getByRole('main').getByRole('listitem')).toHaveText([
          `${REPOSITORY}${readAt}`,
        ]);
        await expect(getBarLink(page, queueLink)).toHaveAttribute('href', QUEUE_PATH);
        await expectMarked(page, title, 'page');
      });

      test('says that there is no connection behind the recorded data', async ({ page }) => {
        await page.goto(SETTINGS_PATH);
        const section = page.getByRole('main').locator('section', {
          has: page.getByRole('heading', { name: 'GitHub', exact: true }),
        });

        await expect(section.getByText(connectionNote)).toBeVisible();
        await expect(section.getByRole('status')).toHaveCount(NONE);
        await expect(section.getByRole('alert')).toHaveCount(NONE);
      });

      test('says that recorded data cannot be changed, and offers nothing', async ({ page }) => {
        await page.goto(SETTINGS_PATH);
        const main = page.getByRole('main');

        await expect(main.getByText(demoNote)).toBeVisible();
        await expect(main.getByText(liveModeNote)).toBeVisible();
        await expect(main.getByRole('textbox')).toHaveCount(NONE);
        await expect(main.getByRole('button')).toHaveCount(NONE);
      });
    });
  },
);
