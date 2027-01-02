import type { Page } from '@playwright/test';

import { expect, test } from '@playwright/test';

import { QUEUE_API_PATTERN, RECORDED_NOW, RECORDED_TIME_ZONE } from '../constants/queue-page';
import { ERROR_ANSWER, expectNothingOfError } from '../fixtures/error-answer';

const QUIET_LINE_NAME = '2 quiet merges';
const FIRST_QUIET_TITLE = 'docs(sdd): add stories 15 to 19 to the pilot backlog';
const SECOND_QUIET_TITLE = 'test(api): check the seed data files in the build output';
const STOPPED_DETAIL =
  "The import screen reads well on a phone · “This story waits for the owner's decision on A2.”";
const FALLBACK_TIME_ZONE = 'UTC';
const NO_ANIMATION = 0;
const REFRESH_INTERVAL_MS = 60_000;
const AFTER_TIME_LIMIT = { timeout: 15_000 };

const tabToQuietLine = async (page: Page): Promise<void> => {
  // Two links of the top bar, two cards, then the title and "Seen" of each of the two rows, then the line itself.
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: QUIET_LINE_NAME })).toBeFocused();
};

const waitForRefresh = async (page: Page): Promise<void> => {
  const request = page.waitForRequest(QUEUE_API_PATTERN);
  await page.clock.fastForward(REFRESH_INTERVAL_MS);
  await request;
};

test.use({ locale: 'en-US', timezoneId: RECORDED_TIME_ZONE });

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(RECORDED_NOW);
});

test('shows the recorded items that wait, above the merged ones', async ({ page }) => {
  await page.goto('/');

  const cardList = page.getByRole('main').getByRole('list').first().getByRole('listitem');

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('2 wait for you');
  await expect(page.getByRole('heading', { level: 2 })).toHaveText('Merged without you');
  await expect(cardList).toHaveText([/^#229.*44 min$/u, /^#230.*20 min$/u]);
  await expect(cardList.last()).toContainText(STOPPED_DETAIL);
  await expect(
    cardList.getByRole('link', { name: 'Approval needed: 325 lines of agent rules and scripts' }),
  ).toHaveAttribute('href', '/owner/supertool/229');
  await expect(
    cardList.getByRole('link', { name: 'The agent stopped: A2 differs from the story' }),
  ).toHaveAttribute('href', '/owner/supertool/230');
  await expect(cardList.last().locator('code')).toHaveText('A2');
  await expect(cardList.last()).not.toContainText('`');
});

test('shows the recorded days', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { level: 3 })).toHaveText([
    'Today, December 24',
    'Yesterday, December 23',
    'December 22',
  ]);
  await expect(page.getByRole('banner')).toContainText('Updated 2 minutes ago');
  await expect(
    page.getByRole('link', { name: '8 questions to you, not answered' }),
  ).toHaveAttribute('href', '/owner/supertool/190');
});

test('shows the Markdown in the first question of #195', async ({ page }) => {
  await page.goto('/');

  const row = page.getByRole('listitem').filter({ hasText: '#195' });

  await expect(row.locator('strong')).toHaveText('View by category:');
  await expect(row).not.toContainText('*');
});

test('asks for the queue in the time zone of the browser', async ({ page }) => {
  const requestPromise = page.waitForRequest(QUEUE_API_PATTERN);
  await page.goto('/');

  const request = await requestPromise;
  const { searchParams } = new URL(request.url());

  const browserTimeZone = await page.evaluate(
    () => new Intl.DateTimeFormat().resolvedOptions().timeZone,
  );

  expect(browserTimeZone).not.toBe(FALLBACK_TIME_ZONE);
  expect(searchParams.get('timeZone')).toBe(browserTimeZone);
});

test('opens the quiet line of a day with the keyboard', async ({ page }) => {
  await page.goto('/');

  const firstLink = page.getByRole('link', { name: FIRST_QUIET_TITLE });

  await expect(page.getByRole('button', { name: QUIET_LINE_NAME })).toBeVisible();
  await expect(firstLink).toBeHidden();

  await tabToQuietLine(page);
  await page.keyboard.press('Enter');

  await expect(page.getByText('#222')).toBeVisible();
  await expect(firstLink).toHaveAttribute('href', '/owner/supertool/222');
  await expect(page.getByRole('link', { name: SECOND_QUIET_TITLE })).toHaveAttribute(
    'href',
    '/owner/supertool/224',
  );
});

test('says that the API does not answer, and shows the queue after another try', async ({
  page,
}) => {
  await page.route(QUEUE_API_PATTERN, async (route) => route.abort());
  await page.goto('/');

  await expect(page.getByRole('alert')).toContainText('The API does not answer.');

  await page.unroute(QUEUE_API_PATTERN);
  await page.getByRole('button', { name: 'Try again' }).click();

  await expect(page.getByRole('heading', { name: 'Today, December 24' })).toBeVisible();
  await expect(page.getByRole('alert')).toBeHidden();
});

test('says that the API answered with an error, and nothing else of the answer', async ({
  page,
}) => {
  await page.route(QUEUE_API_PATTERN, async (route) => route.fulfill(ERROR_ANSWER));
  await page.goto('/');

  await expect(page.getByRole('alert')).toContainText('The API answered with the error 500.');
  await expectNothingOfError(page);
});

test('says that the API does not answer when the first request stays open', async ({ page }) => {
  await page.route(QUEUE_API_PATTERN, () => undefined);
  await page.goto('/');

  await expect(page.getByRole('status', { name: 'Loading the queue' })).toBeVisible();
  await expect(page.getByRole('alert')).toContainText('The API does not answer.', AFTER_TIME_LIMIT);
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
});

test('keeps the rows and says that the API does not answer when a refresh stays open', async ({
  page,
}) => {
  await page.goto('/');

  const day = page.getByRole('heading', { name: 'Today, December 24' });

  await expect(day).toBeVisible();

  await page.route(QUEUE_API_PATTERN, () => undefined);
  await waitForRefresh(page);

  await expect(page.getByRole('status')).toContainText(
    'The API does not answer.',
    AFTER_TIME_LIMIT,
  );
  await expect(day).toBeVisible();

  await waitForRefresh(page);
});

(
  [
    { reducedMotion: 'reduce', isMoving: false },
    { reducedMotion: 'no-preference', isMoving: true },
  ] as const
).forEach(({ reducedMotion, isMoving }) => {
  test(`the skeleton with the motion preference "${reducedMotion}"`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    await page.route(QUEUE_API_PATTERN, () => undefined);
    await page.goto('/');

    const bar = page.getByRole('status', { name: 'Loading the queue' }).locator('span').first();

    await expect(bar).toBeVisible();
    const animationCount = await bar.evaluate((element) => element.getAnimations().length);

    expect(animationCount > NO_ANIMATION).toBe(isMoving);
  });
});
