import type { Locator, Page } from '@playwright/test';

import { expect } from '@playwright/test';

import { STOPPED_PATH } from '../constants/item-page';
import { RECORDED_NOW, RECORDED_TIME_ZONE } from '../constants/queue-page';
import { test } from '../fixtures/own-api';

const COMMENTS_PATTERN = '**/api/items/owner/supertool/230/comments';
const CARD_NAME = 'The agent stopped: A2 differs from the story';
const OTHER_CARD_NAME = 'Approval needed: 325 lines of agent rules and scripts';
const TEXT = 'Take the shorter one.';
const OPEN = 'Answer';
const FIELD = 'Your answer';
const SEND = 'Send and let the agent continue';
const MESSAGE = 'Posted: supertool #230. The agent can continue.';
const LOW_WINDOW = { width: 1440, height: 400 };
const PHONE = { width: 412, height: 915 };
const QUEUE_SCROLL = 60;
const TOP = 0;
const BAD_GATEWAY = 502;
const TAB_COUNT = 12;
const ONE = 1;

const getScroll = async (page: Page): Promise<number> => page.evaluate(() => window.scrollY);

/** What has the focus outside the dialog after each of many Tab keys. The body has it between two rounds. */
const getFocusedOutside = async (page: Page, leftCount = TAB_COUNT): Promise<string[]> => {
  if (leftCount === TOP) {
    return [];
  }

  await page.keyboard.press('Tab');
  const outside = await page.evaluate(() => {
    const element = document.activeElement;

    return element === null || element === document.body || element.closest('dialog') !== null
      ? []
      : [element.outerHTML];
  });

  return [...outside, ...(await getFocusedOutside(page, leftCount - ONE))];
};

const expectAnswered = async (page: Page): Promise<void> => {
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('1 waits for you');
  await expect(page.getByText(MESSAGE)).toBeVisible();
  await expect(page.getByRole('link', { name: CARD_NAME })).toBeHidden();
  await expect(page.getByRole('link', { name: OTHER_CARD_NAME })).toBeVisible();
  // No card followed.
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  await expect.poll(async () => getScroll(page)).toBe(TOP);
};

/** Through the queue, so that it is known which card follows. */
const openFromQueue = async (page: Page): Promise<void> => {
  await page.goto('/');
  await page.getByRole('link', { name: CARD_NAME }).click();
};

const openDialog = async (page: Page): Promise<Locator> => {
  await page.getByRole('button', { name: OPEN, exact: true }).press('Enter');
  const dialog = page.getByRole('dialog', { name: FIELD });
  await expect(dialog.getByRole('textbox')).toBeFocused();

  return dialog;
};

const CLOSE_LIST = [
  {
    name: 'Escape',
    run: async (page: Page): Promise<void> => {
      await page.keyboard.press('Escape');
    },
  },
  {
    name: 'its button',
    run: async (page: Page): Promise<void> => {
      await page.getByRole('button', { name: 'Close' }).click();
    },
  },
];

test.use({ locale: 'en-US', timezoneId: RECORDED_TIME_ZONE });

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(RECORDED_NOW);
});

test('answers #230 from the scrolled queue, which opens at its top', async ({ page }) => {
  await page.setViewportSize(LOW_WINDOW);
  await page.goto('/');
  await expect(page.getByRole('link', { name: CARD_NAME })).toBeVisible();
  await page.mouse.wheel(TOP, QUEUE_SCROLL);
  await expect.poll(async () => getScroll(page)).toBe(QUEUE_SCROLL);
  await page.getByRole('link', { name: CARD_NAME }).click();

  await page.getByRole('textbox', { name: FIELD }).fill(TEXT);
  await page.getByRole('button', { name: SEND }).click();

  await expectAnswered(page);
});

test('answers #230 with the keyboard only', async ({ page }) => {
  await openFromQueue(page);
  const field = page.getByRole('textbox', { name: FIELD });
  await expect(field).toBeVisible();
  await expect(async () => {
    await page.keyboard.press('Tab');

    expect(await field.evaluate((element) => element.matches(':focus'))).toBe(true);
  }).toPass();
  await page.keyboard.type(TEXT);
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: SEND })).toBeFocused();
  await page.keyboard.press('Enter');

  await expectAnswered(page);
});

test('comments on #229, and the focus goes to the next card', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: OTHER_CARD_NAME }).click();
  await page.getByRole('textbox', { name: 'Your comment' }).fill(TEXT);
  await page.getByRole('button', { name: 'Comment', exact: true }).click();

  await expect(page).toHaveURL('/');
  await expect(page.getByText('Posted: supertool #229.', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: OTHER_CARD_NAME })).toBeHidden();
  await expect(page.getByRole('link', { name: CARD_NAME })).toBeFocused();
});

test('keeps the text over a visit to the queue', async ({ page }) => {
  await page.goto(STOPPED_PATH);
  await page.getByRole('textbox', { name: FIELD }).fill(TEXT);
  await page.getByRole('link', { name: 'Back to the queue' }).click();
  await page.getByRole('link', { name: CARD_NAME }).click();

  await expect(page.getByRole('textbox', { name: FIELD })).toHaveValue(TEXT);
});

test('removes only the label with another try', async ({ page }) => {
  const requestList: unknown[] = [];
  await page.route(COMMENTS_PATTERN, async (route) => {
    requestList.push(route.request().postDataJSON());
    await (requestList.length > ONE
      ? route.fulfill({ json: { isResumed: true } })
      : route.fulfill({
          status: BAD_GATEWAY,
          json: {
            code: 'GITHUB_FAILED',
            commentState: 'POSTED',
            labelState: 'SET',
            gitHubFailureCode: 'ACCESS_DENIED',
          },
        }));
  });
  await page.goto(STOPPED_PATH);
  await page.getByRole('textbox', { name: FIELD }).fill(TEXT);
  await page.getByRole('button', { name: SEND }).click();
  await expect(page.getByRole('alert')).toContainText(
    'Your comment is posted. The label that stops the agent is still there.',
  );
  await expect(page.getByRole('textbox', { name: FIELD })).toHaveValue('');

  await page.getByRole('button', { name: 'Try again' }).click();

  await expect(page.getByText(MESSAGE)).toBeVisible();
  expect(requestList).toEqual([
    { body: TEXT, resume: true },
    { body: null, resume: true },
  ]);
});

test.describe('on a phone', () => {
  test.use({ viewport: PHONE });

  test('has the focus in the dialog, and the page behind it out of reach', async ({ page }) => {
    await page.goto(STOPPED_PATH);
    await expect(page.getByRole('button', { name: OPEN, exact: true })).toBeVisible();
    await expect(page.getByRole('textbox')).toBeHidden();
    await openDialog(page);

    expect(await getFocusedOutside(page)).toEqual([]);
  });

  for (const close of CLOSE_LIST) {
    test(`gives the focus back and keeps the text after ${close.name}`, async ({ page }) => {
      await page.goto(STOPPED_PATH);
      const dialog = await openDialog(page);
      await page.keyboard.type(TEXT);
      await close.run(page);

      await expect(dialog).toBeHidden();
      await expect(page.getByRole('button', { name: OPEN, exact: true })).toBeFocused();
      await openDialog(page);
      await expect(dialog.getByRole('textbox')).toHaveValue(TEXT);
    });
  }

  test('sends from the dialog', async ({ page }) => {
    await openFromQueue(page);
    await page.getByRole('button', { name: 'Answer', exact: true }).click();
    await page.keyboard.type(TEXT);
    await page.getByRole('dialog').getByRole('button', { name: SEND }).click();

    await expect(page.getByRole('dialog')).toBeHidden();
    await expectAnswered(page);
  });
});

test.describe('in Ukrainian', () => {
  test.use({ locale: 'uk-UA' });

  test('answers #230 and says so', async ({ page }) => {
    await page.goto(STOPPED_PATH);
    await page.getByRole('textbox', { name: 'Твоя відповідь' }).fill(TEXT);
    await page.getByRole('button', { name: 'Надіслати і дати агенту продовжити' }).click();

    await expect(
      page.getByText('Опубліковано: supertool #230. Агент може продовжити.'),
    ).toBeVisible();
  });
});
