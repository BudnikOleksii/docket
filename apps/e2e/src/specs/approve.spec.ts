import type { Page } from '@playwright/test';

import { expect } from '@playwright/test';

import { ITEM_PATH } from '../constants/item-page';
import { RECORDED_NOW, RECORDED_TIME_ZONE } from '../constants/queue-page';
import { test } from '../fixtures/own-api';

const CARD_NAME = 'Approval needed: 325 lines of agent rules and scripts';
const NEXT_CARD_NAME = 'The agent stopped: A2 differs from the story';
const APPROVE = 'Approve commit 0bf46d3';
const MESSAGE = 'Approved: supertool #229, commit 0bf46d3.';
const APPROVALS_PATTERN = '**/api/items/owner/supertool/229/approvals';
const READ_SHA = '0bf46d3116ff4eeddbb121e3c4e491e8f0200156';
const NEW_SHA = '3b279fed0b6ebc22c2717bf536ba5bdfdfe17382';
const LOW_WINDOW = { width: 1440, height: 400 };
const QUEUE_SCROLL = 60;
const TOP = 0;
const OK = 200;
const CONFLICT = 409;
const BAD_GATEWAY = 502;
const ONCE = 1;
const NO_DELAY = 0;

const getScroll = async (page: Page): Promise<number> => page.evaluate(() => window.scrollY);

const expectApproved = async (page: Page): Promise<void> => {
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('1 waits for you');
  await expect(page.getByText(MESSAGE)).toBeVisible();
  await expect(page.getByRole('link', { name: CARD_NAME })).toBeHidden();
  await expect(page.getByRole('link', { name: NEXT_CARD_NAME })).toBeFocused();
  await expect.poll(async () => getScroll(page)).toBe(TOP);
};

const tabTo = async (page: Page, name: string): Promise<void> => {
  const button = page.getByRole('button', { name });

  await expect(async () => {
    await page.keyboard.press('Tab');

    expect(await button.evaluate((element) => element.matches(':focus'))).toBe(true);
  }).toPass({ intervals: [NO_DELAY] });
};

/** Over the two links of the top bar. */
const tabToFirstCard = async (page: Page): Promise<void> => {
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
};

/** The answer to the first attempts, which do not reach the API. */
const answerApproval = async (
  page: Page,
  { status, times, body }: { status: number; times: number; body: object },
): Promise<void> => {
  await page.route(
    APPROVALS_PATTERN,
    async (route) => {
      await route.fulfill({ status, json: body });
    },
    { times },
  );
};

const scrollQueue = async (page: Page): Promise<void> => {
  await page.mouse.wheel(TOP, QUEUE_SCROLL);
  await expect.poll(async () => getScroll(page)).toBe(QUEUE_SCROLL);
};

/**
 * The queue after an approval, scrolled down. The API knows nothing of this approval, so its card
 * comes back and can be approved again.
 */
const openScrolledQueueAfterApproval = async (page: Page): Promise<void> => {
  await answerApproval(page, { status: OK, times: ONCE, body: { headSha: READ_SHA } });
  await page.setViewportSize(LOW_WINDOW);
  await page.goto(ITEM_PATH);
  await page.getByRole('button', { name: APPROVE }).click();
  await expect(page.getByText(MESSAGE)).toBeVisible();
  await expect(page.getByRole('link', { name: CARD_NAME })).toBeVisible();
  await expect.poll(async () => getScroll(page)).toBe(TOP);
  await scrollQueue(page);
};

test.use({ locale: 'en-US', timezoneId: RECORDED_TIME_ZONE });

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(RECORDED_NOW);
});

test('approves #229 from the scrolled queue, which opens at its top', async ({ page }) => {
  await page.setViewportSize(LOW_WINDOW);
  await page.goto('/');
  await expect(page.getByRole('link', { name: CARD_NAME })).toBeVisible();
  await scrollQueue(page);
  await page.getByRole('link', { name: CARD_NAME }).click();

  await page.getByRole('button', { name: APPROVE }).click();

  await expectApproved(page);
});

test('opens the queue at its top also when the tab was reloaded since the last approval', async ({
  page,
}) => {
  await openScrolledQueueAfterApproval(page);
  await page.reload();
  await page.getByRole('link', { name: CARD_NAME }).click();

  await page.getByRole('button', { name: APPROVE }).click();

  await expectApproved(page);
});

test('keeps the place of the queue when it is reloaded after an approval', async ({ page }) => {
  await openScrolledQueueAfterApproval(page);

  await page.reload();

  await expect(page.getByRole('link', { name: CARD_NAME })).toBeVisible();
  await expect.poll(async () => getScroll(page)).toBe(QUEUE_SCROLL);
  await expect(page.getByText(MESSAGE)).toBeHidden();
});

test('keeps the place of the queue also when the page of an item is reloaded', async ({ page }) => {
  await openScrolledQueueAfterApproval(page);
  await page.getByRole('link', { name: CARD_NAME }).click();
  await expect(page.getByRole('button', { name: APPROVE })).toBeVisible();
  await page.reload();
  await page.getByRole('link', { name: 'Back to the queue' }).click();

  await expect(page.getByRole('link', { name: CARD_NAME })).toBeVisible();
  await expect.poll(async () => getScroll(page)).toBe(QUEUE_SCROLL);
});

test('keeps the place of the queue also when the settings are reloaded', async ({ page }) => {
  await openScrolledQueueAfterApproval(page);
  await page.getByRole('link', { name: 'Settings', exact: true }).click();
  await expect(page).toHaveTitle('Docket: settings');
  await page.reload();
  await page.getByRole('link', { name: 'Queue', exact: true }).click();

  await expect(page.getByRole('link', { name: CARD_NAME })).toBeVisible();
  await expect.poll(async () => getScroll(page)).toBe(QUEUE_SCROLL);
});

test('approves #229 with the keyboard only', async ({ page }) => {
  await page.goto('/');
  const card = page.getByRole('link', { name: CARD_NAME });
  await expect(card).toBeVisible();
  await tabToFirstCard(page);
  await expect(card).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(ITEM_PATH);

  await tabTo(page, APPROVE);
  await page.keyboard.press('Enter');

  await expectApproved(page);
});

test.describe('in Ukrainian', () => {
  test.use({ locale: 'uk-UA' });

  test('approves #229 and says so', async ({ page }) => {
    await page.goto(ITEM_PATH);
    await page.getByRole('button', { name: 'Схвалити коміт 0bf46d3' }).click();

    await expect(page.getByText('Схвалено: supertool #229, коміт 0bf46d3.')).toBeVisible();
  });
});

test('approves #229 opened by its address, and shows the message once', async ({ page }) => {
  await page.goto(ITEM_PATH);
  await page.getByRole('button', { name: APPROVE }).click();
  await expectApproved(page);

  await page.getByRole('link', { name: NEXT_CARD_NAME }).click();
  await expect(page.getByRole('heading', { level: 1, name: NEXT_CARD_NAME })).toBeVisible();
  await page.goBack();

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('1 waits for you');
  await expect(page.getByText(MESSAGE)).toBeHidden();
  await expect(page.getByRole('link', { name: NEXT_CARD_NAME })).not.toBeFocused();
});

test('has no button on the page of #229 when "back" leads to it after the approval', async ({
  page,
}) => {
  await page.goto(ITEM_PATH);
  await page.getByRole('button', { name: APPROVE }).click();
  await expectApproved(page);

  await page.goBack();

  await expect(page).toHaveURL(ITEM_PATH);
  await expect(page.getByRole('link', { name: 'Diff on GitHub' })).toBeVisible();
  await expect(page.getByRole('button', { name: APPROVE })).toBeHidden();
});

test('names the new commit when the head has moved', async ({ page }) => {
  await answerApproval(page, {
    status: CONFLICT,
    times: ONCE,
    body: {
      code: 'HEAD_MOVED',
      headSha: NEW_SHA,
      labelState: 'NOT_SET',
      gitHubFailureCode: null,
    },
  });
  await page.goto(ITEM_PATH);
  await page.getByRole('button', { name: APPROVE }).click();

  await expect(
    page.getByText('There is a new commit, 3b279fe. The page showed 0bf46d3.'),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Approve commit 3b279fe' })).toBeDisabled();
  await expect(page.getByRole('link', { name: 'What changed on GitHub' })).toHaveAttribute(
    'href',
    `https://github.com/owner/supertool/compare/${READ_SHA}..${NEW_SHA}`,
  );
  await expect(page).toHaveURL(ITEM_PATH);
});

test('says why GitHub refused, and approves with another try', async ({ page }) => {
  await answerApproval(page, {
    status: BAD_GATEWAY,
    times: ONCE,
    body: {
      code: 'GITHUB_FAILED',
      headSha: READ_SHA,
      labelState: 'NOT_SET',
      gitHubFailureCode: 'GITHUB_NOT_ANSWERING',
    },
  });
  await page.goto(ITEM_PATH);
  await page.getByRole('button', { name: APPROVE }).click();
  await expect(page.getByRole('alert')).toContainText('GitHub does not answer.');

  await page.getByRole('button', { name: 'Try again' }).click();

  await expectApproved(page);
});
