import type { Locator, Page } from '@playwright/test';

import { AxeBuilder } from '@axe-core/playwright';
import { expect } from '@playwright/test';

import { MERGED_PATH } from '../constants/item-page';
import { RECORDED_NOW, RECORDED_TIME_ZONE } from '../constants/queue-page';
import { test } from '../fixtures/own-api';

const ROW_PATH = '/owner/supertool/131';
const ISSUE_PATTERN = '**/api/items/*/*/*/issues';
const CARD_NAME = '10 questions to you, not answered';
const QUESTION = 'The form of a category offers only main categories as parents.';
const TEXT = `Pull request #196, merge commit 6ac359535809a1bb5ac02feb70741d8b1225a4da\n\n> ${QUESTION}`;
const ROW_TEXT = 'Pull request #131, merge commit 2ee4df6e00f1ae6067c13fbc6d2392339a842600';
const TITLE = 'Offer every category as a parent';
const CREATE = 'Create issue';
const LINK = 'Issue #232';
const LINK_URL = 'https://github.com/owner/supertool/issues/232';
const PHONE = { width: 412, height: 915 };
const BAD_GATEWAY = 502;
const NOTHING = 0;
const NO_DELAY = 0;

const NOT_KNOWN = {
  code: 'GITHUB_FAILED',
  issueState: 'NOT_KNOWN',
  issueNumber: null,
  gitHubFailureCode: 'GITHUB_NOT_ANSWERING',
};
const NOT_STORED = {
  code: 'NOT_STORED',
  issueState: 'CREATED',
  issueNumber: 232,
  gitHubFailureCode: null,
};

const getDialog = (page: Page): Locator => page.getByRole('dialog', { name: 'New issue' });

const getOpenButton = (page: Page): Locator =>
  page.getByRole('button', { name: `Issue ${QUESTION}`, exact: true });

const getLink = (page: Page): Locator => page.getByRole('link', { name: LINK, exact: true });

const getCreateButton = (page: Page): Locator =>
  getDialog(page).getByRole('button', { name: CREATE });

const openDialog = async (page: Page, button = getOpenButton(page)): Promise<void> => {
  await button.click();
  await expect(getDialog(page).getByRole('textbox', { name: 'Title' })).toBeFocused();
};

/** The title has the focus. */
const typeAndCreate = async (page: Page): Promise<void> => {
  await page.keyboard.type(TITLE);
  await getCreateButton(page).click();
};

/** Notes each request that creates an issue. */
const watchIssues = (page: Page): unknown[] => {
  const bodyList: unknown[] = [];
  page.on('request', (request) => {
    if (request.method() === 'POST') {
      bodyList.push(request.postDataJSON());
    }
  });

  return bodyList;
};

/** The API says it, without an issue. */
const refuseIssues = async (page: Page, refusal: object): Promise<void> => {
  await page.route(ISSUE_PATTERN, async (route) => {
    await route.fulfill({ status: BAD_GATEWAY, json: refusal });
  });
};

const tabTo = async (page: Page, target: Locator): Promise<void> => {
  await expect(async () => {
    await page.keyboard.press('Tab');

    expect(await target.evaluate((element) => element.matches(':focus'))).toBe(true);
  }).toPass({ intervals: [NO_DELAY] });
};

/** With the keys, from the focused button and back to it. */
const openAndClose = async (page: Page): Promise<void> => {
  await page.keyboard.press('Enter');
  await expect(getDialog(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(getOpenButton(page)).toBeFocused();
};

const expectCreated = async (page: Page): Promise<void> => {
  await expect(getDialog(page)).toBeHidden();
  await expect(getLink(page)).toHaveAttribute('href', LINK_URL);
  await expect(page.getByRole('checkbox').first()).toBeChecked();
  await expect(page.getByText('1 of 10 looked at')).toBeVisible();
  await expect(getOpenButton(page)).toHaveCount(NOTHING);
};

const expectNoBarrier = async (page: Page): Promise<void> => {
  const { violations } = await new AxeBuilder({ page }).analyze();
  const contentWidth = await page.evaluate(() => document.documentElement.scrollWidth);

  expect(violations).toEqual([]);
  expect(contentWidth).toBeLessThanOrEqual(PHONE.width);
};

test.use({ locale: 'en-US', timezoneId: RECORDED_TIME_ZONE });

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(RECORDED_NOW);
});

test('creates an issue from the first question of #196', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: CARD_NAME }).click();
  await openDialog(page);
  await expect(getDialog(page).getByRole('textbox', { name: 'Text' })).toHaveValue(TEXT);
  await typeAndCreate(page);
  await expectCreated(page);

  await page.reload();
  await expectCreated(page);
  await page.goto('/');
  await expect(page.getByRole('listitem').filter({ hasText: '#196' })).toContainText('1 / 10');
});

test('creates an issue from #131, which is then seen', async ({ page }) => {
  await page.goto(ROW_PATH);
  await openDialog(page, page.getByRole('button', { name: 'Issue', exact: true }));
  await expect(getDialog(page).getByRole('textbox', { name: 'Text' })).toHaveValue(ROW_TEXT);
  await typeAndCreate(page);

  await expect(getLink(page)).toBeFocused();
  await expect(page.getByRole('button', { name: 'Issue', exact: true })).toHaveCount(NOTHING);
  await page.getByRole('button', { name: 'Bring back', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Seen', exact: true })).toBeVisible();
  await expect(getLink(page)).toBeVisible();
});

test('creates an issue with the keyboard only', async ({ page }) => {
  await page.goto(MERGED_PATH);
  await expect(getOpenButton(page)).toBeVisible();
  await tabTo(page, getOpenButton(page));
  await openAndClose(page);

  await page.keyboard.press('Enter');
  await page.keyboard.type(TITLE);
  await tabTo(page, getCreateButton(page));
  await page.keyboard.press('Enter');
  await expect(getLink(page)).toBeFocused();
});

test('sends one request for a double click', async ({ page }) => {
  const bodyList = watchIssues(page);
  await page.goto(MERGED_PATH);
  await openDialog(page);
  await page.keyboard.type(TITLE);
  await getCreateButton(page).dblclick();
  await expectCreated(page);
  await page.reload();
  await expectCreated(page);

  expect(bodyList).toEqual([expect.objectContaining({ title: TITLE, body: TEXT })]);
});

test('keeps what was typed when it is not known whether the issue exists', async ({ page }) => {
  await refuseIssues(page, NOT_KNOWN);
  await page.goto(MERGED_PATH);
  await openDialog(page);
  await typeAndCreate(page);

  await expect(getDialog(page).getByRole('alert')).toContainText('It is not known');
  await expect(getDialog(page).getByRole('textbox', { name: 'Title' })).toHaveValue(TITLE);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('alert').getByRole('link')).toHaveAttribute(
    'href',
    'https://github.com/owner/supertool/issues',
  );
});

test('offers no second issue when the number was not kept', async ({ page }) => {
  await refuseIssues(page, NOT_STORED);
  await page.goto(MERGED_PATH);
  await openDialog(page);
  await typeAndCreate(page);

  await expect(getDialog(page).getByRole('alert')).toContainText('could not keep its number');
  await expect(getDialog(page).getByRole('link', { name: LINK })).toHaveAttribute('href', LINK_URL);
  await expect(getCreateButton(page)).toHaveCount(NOTHING);
});

test('has no barrier on a phone, empty and with an alert', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await refuseIssues(page, NOT_KNOWN);
  await page.goto(MERGED_PATH);
  await openDialog(page);
  await expectNoBarrier(page);

  await typeAndCreate(page);
  await expect(getDialog(page).getByRole('alert')).toBeVisible();
  await expectNoBarrier(page);
});
