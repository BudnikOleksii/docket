import type { Page } from '@playwright/test';

import { expect, test } from '@playwright/test';

import { QUEUE_API_PATTERN, RECORDED_NOW, RECORDED_TIME_ZONE } from '../constants/queue-page';

const QUIET_LINE_NAME = '2 quiet merges';
const FIRST_QUIET_TITLE = 'docs(sdd): add stories 15 to 19 to the pilot backlog';
const SECOND_QUIET_TITLE = 'test(api): check the seed data files in the build output';
const NO_ANIMATION = 0;

const tabToQuietLine = async (page: Page): Promise<void> => {
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: QUIET_LINE_NAME })).toBeFocused();
};

test.use({ locale: 'en-US', timezoneId: RECORDED_TIME_ZONE });

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(RECORDED_NOW);
});

test('shows the recorded days', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { level: 2 })).toHaveText([
    'Today, December 24',
    'Yesterday, December 23',
    'December 22',
  ]);
  await expect(page.getByRole('banner')).toContainText('Updated 2 minutes ago');
  await expect(
    page.getByRole('link', { name: '8 questions to you, not answered' }),
  ).toHaveAttribute('href', 'https://github.com/owner/supertool/pull/190');
});

test('opens the quiet line of a day with the keyboard', async ({ page }) => {
  await page.goto('/');

  const firstLink = page.getByRole('link', { name: FIRST_QUIET_TITLE });

  await expect(page.getByRole('button', { name: QUIET_LINE_NAME })).toBeVisible();
  await expect(firstLink).toBeHidden();

  await tabToQuietLine(page);
  await page.keyboard.press('Enter');

  await expect(page.getByText('#222')).toBeVisible();
  await expect(firstLink).toHaveAttribute('href', 'https://github.com/owner/supertool/pull/222');
  await expect(page.getByRole('link', { name: SECOND_QUIET_TITLE })).toHaveAttribute(
    'href',
    'https://github.com/owner/supertool/pull/224',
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
