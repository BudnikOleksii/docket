import type { Locator, Page } from '@playwright/test';

import { expect, test } from '@playwright/test';

import {
  ITEM_PATH,
  MERGED_PATH,
  QUIET_PATH,
  REQUIREMENTS_PATH,
  REQUIREMENTS_TITLE,
  STOPPED_PATH,
} from '../constants/item-page';
import { RECORDED_NOW, RECORDED_TIME_ZONE } from '../constants/queue-page';

const CARD_NAME = 'Approval needed: 325 lines of agent rules and scripts';
const STOPPED_NAME = 'The agent stopped: A2 differs from the story';
const OPTION_LIST = [
  /^Accept both differences:/u,
  /^Keep the first part as written:/u,
  /^Neither:/u,
];
const APPROVE = 'Approve commit 0bf46d3';
const DIFF = 'Diff on GitHub';
const EXPLANATION = 'Marks this commit as approved on GitHub.';
const WHOLE = 1;
const WIDE = 1440;
const PHONE = 412;
const PAST_THE_END = 100_000;
const BACK = 'Back to the queue';
const LOW_WINDOW = { width: 1440, height: 400 };
const QUEUE_SCROLL = 60;
const TOP = 0;
const NOTHING = 0;
const QUESTION_COUNT = 10;
const MERGED_NAME = '10 questions to you, not answered';
const QUIET_TITLE = 'feat(ops): run the gates through one script (SDD-12)';
const QUIET_DAY = 'Yesterday, December 23';
const ID_PATTERN = /^[ABC]\d+$/u;
const OPEN_ID_LIST = ['A2', 'B1', 'B2', 'B4', 'A3', 'A5'];
const REST_ID_LIST = ['B3', 'A1', 'A4', 'A6', 'A7', 'A8'];
const WIDTH_LIST = [
  { width: 1440, contentWidth: 1200 },
  { width: 412, contentWidth: 412 },
];

const getScroll = async (page: Page): Promise<number> => page.evaluate(() => window.scrollY);

/** From here on the page counts every skeleton that it shows, also for one frame. */
const countSkeletons = async (page: Page): Promise<void> => {
  await page.evaluate(() => {
    document.documentElement.dataset['skeletons'] = '0';
    new MutationObserver(() => {
      if (document.querySelector('[role="status"][aria-label="Loading the queue"]') !== null) {
        document.documentElement.dataset['skeletons'] = '1';
      }
    }).observe(document.body, { childList: true, subtree: true });
  });
};

const openScrolledQueue = async (page: Page): Promise<void> => {
  await page.setViewportSize(LOW_WINDOW);
  await page.goto('/');
  await expect(page.getByRole('link', { name: CARD_NAME })).toBeVisible();
  await countSkeletons(page);
  await page.mouse.wheel(TOP, QUEUE_SCROLL);
  await expect.poll(async () => getScroll(page)).toBe(QUEUE_SCROLL);
};

const openFromQueue = async (
  page: Page,
  { name, path }: { name: string; path: string },
): Promise<void> => {
  await page.getByRole('link', { name }).click();
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
  await expect(page).toHaveURL(path);
  await expect.poll(async () => getScroll(page)).toBe(TOP);
};

const expectQueueAsBefore = async (page: Page): Promise<void> => {
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('2 wait for you');
  await expect.poll(async () => getScroll(page)).toBe(QUEUE_SCROLL);
  await expect(page.locator('html')).toHaveAttribute('data-skeletons', '0');
};

const getApproveButton = (page: Page): Locator => page.getByRole('button', { name: APPROVE });

const getSection = (page: Page, name: string): Locator =>
  page.locator('section').filter({ has: page.getByRole('heading', { level: 2, name }) });

const getQuietLine = (page: Page): Locator =>
  page
    .getByRole('main')
    .locator('section')
    .filter({ has: page.getByRole('heading', { level: 3, name: QUIET_DAY }) })
    .last()
    .getByRole('button', { name: /quiet merge/u });

const getQuietLink = (page: Page): Locator => page.getByRole('link', { name: QUIET_TITLE });

/** Gives the place of the queue in the window. */
const openScrolledQuietLine = async (page: Page): Promise<number> => {
  await page.setViewportSize(LOW_WINDOW);
  await page.goto('/');
  await getQuietLine(page).click();
  await getQuietLink(page).scrollIntoViewIfNeeded();
  const scroll = await getScroll(page);

  expect(scroll).toBeGreaterThan(TOP);

  return scroll;
};

const openQuiet = async (page: Page): Promise<void> => {
  await getQuietLink(page).click();
  await expect(page).toHaveURL(QUIET_PATH);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(QUIET_TITLE);
  await expect(page.getByText('There was no reason for a row in the queue.')).toBeVisible();
  await expect(page.getByRole('main')).toContainText('11 files, 459 lines');
  await expect(page).toHaveTitle('Docket: supertool #219');
  await expect.poll(async () => getScroll(page)).toBe(TOP);
};

const expectOpenQuietLine = async (page: Page, scroll: number): Promise<void> => {
  await expect(getQuietLine(page)).toHaveAttribute('aria-expanded', 'true');
  await expect(getQuietLink(page)).toBeVisible();
  await expect.poll(async () => getScroll(page)).toBe(scroll);
};

test.use({ locale: 'en-US', timezoneId: RECORDED_TIME_ZONE });

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(RECORDED_NOW);
});

[
  { number: 229, name: CARD_NAME, path: ITEM_PATH },
  { number: 230, name: STOPPED_NAME, path: STOPPED_PATH },
].forEach(({ number, ...card }) => {
  test(`opens #${number} from the queue and goes back to the same place`, async ({ page }) => {
    await openScrolledQueue(page);

    await openFromQueue(page, card);
    await page.getByRole('link', { name: BACK }).click();
    await expectQueueAsBefore(page);

    await openFromQueue(page, card);
    await page.goBack();
    await expectQueueAsBefore(page);
  });
});

test('opens by its address, shows the recorded groups and leads to the queue', async ({ page }) => {
  await page.goto(ITEM_PATH);

  await expect(page).toHaveTitle('Docket: supertool #229');
  await expect(page.getByRole('heading', { level: 2 })).toHaveText([
    'Rules 3 files, 22 lines',
    'Code 4 files, 82 lines',
    'Tests 5 files, 221 lines',
  ]);
  await expect(page.getByRole('main')).toContainText('3 other files, 23 lines');
  await expect(page.getByRole('link', { name: 'Diff on GitHub' })).toHaveAttribute(
    'href',
    'https://github.com/owner/supertool/pull/229/files',
  );

  await page.getByRole('link', { name: BACK }).click();

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('2 wait for you');
  await expect(page).toHaveTitle('Docket: attention queue');
});

test('shows the recorded requirements of #231 and folds those without open points', async ({
  page,
}) => {
  await page.goto(REQUIREMENTS_PATH);
  const idList = page.getByText(ID_PATTERN).filter({ visible: true });

  await expect(page.getByRole('heading', { level: 1 })).toHaveText(REQUIREMENTS_TITLE);
  await expect(page.getByRole('heading', { level: 2 })).toHaveText(['Requirements of the story']);
  await expect(idList).toHaveText(OPEN_ID_LIST);
  await expect(page.getByRole('link', { name: 'Whole review on GitHub' })).toHaveAttribute(
    'href',
    'https://github.com/owner/supertool/pull/231#issuecomment-8033339926',
  );

  await page.getByRole('button', { name: '6 items without open points' }).click();

  await expect(idList).toHaveText([...OPEN_ID_LIST, ...REST_ID_LIST]);
  await expect(page.getByRole('link', { name: /format-file-size\.ts:8-11$/u })).toHaveAttribute(
    'href',
    'https://github.com/owner/supertool/blob/3b279fed0b6ebc22c2717bf536ba5bdfdfe17382/packages/features/src/transactions-import/ui/import-flow/format-file-size.ts#L8-L11',
  );
});

test('shows the requirement of #230 that is not met and why', async ({ page }) => {
  await page.goto(STOPPED_PATH);
  const section = getSection(page, 'What the story asked for');

  await expect(page).toHaveTitle('Docket: supertool #230');
  await expect(section.getByText('A2', { exact: true })).toBeVisible();
  await expect(section).toContainText(
    'Visual QA through docs/ai/knowledge/visual-qa.md in both themes',
  );
  await expect(section.locator('code').filter({ hasText: 'visual-qa.md' }).first()).toBeVisible();
  await expect(section).toContainText('A2 is met with two differences.');
});

test('shows the whole report of #230 with its three options', async ({ page }) => {
  await page.goto(STOPPED_PATH);
  const section = getSection(page, 'What the agent says');

  await expect(section).toContainText("This story waits for the owner's decision on A2.");
  await expect(section.locator('ul').getByRole('listitem')).toHaveText(OPTION_LIST);
  await expect(section).toContainText('State of #231 (after the first code review).');
  await expect(section.getByRole('link', { name: 'Comment on GitHub' })).toHaveAttribute(
    'href',
    'https://github.com/owner/supertool/issues/230#issuecomment-8033233308',
  );
});

test('leads from #230 to the top of the page of its pull request', async ({ page }) => {
  await page.setViewportSize(LOW_WINDOW);
  await page.goto(STOPPED_PATH);
  await expect(page.getByRole('heading', { level: 1, name: STOPPED_NAME })).toBeVisible();
  await page.mouse.wheel(TOP, QUEUE_SCROLL);
  await expect.poll(async () => getScroll(page)).toBe(QUEUE_SCROLL);

  await page.getByRole('link', { name: 'Pull request #231' }).click();

  await expect(page).toHaveURL(REQUIREMENTS_PATH);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(REQUIREMENTS_TITLE);
  await expect.poll(async () => getScroll(page)).toBe(TOP);
});

test('shows no requirements on #229, whose review has no story', async ({ page }) => {
  await page.goto(ITEM_PATH);

  await expect(page.getByRole('heading', { level: 1, name: CARD_NAME })).toBeVisible();
  await expect(page.getByText(ID_PATTERN)).toHaveCount(NOTHING);
  await expect(page.getByRole('link', { name: 'Whole review on GitHub' })).toHaveCount(NOTHING);
});

test('opens the merged #196 from its row, with its questions and its changed specs', async ({
  page,
}) => {
  const listList = page.getByRole('main').getByRole('list');

  await page.goto('/');
  await page.getByRole('link', { name: MERGED_NAME }).click();

  await expect(page).toHaveURL(MERGED_PATH);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(MERGED_NAME);
  await expect(page.getByRole('heading', { level: 2 })).toHaveText([
    'What a user can notice',
    'Specs that changed',
  ]);

  await expect(listList.first().getByRole('listitem')).toHaveCount(QUESTION_COUNT);
  await expect(listList.last().getByRole('link')).toHaveText(['categories', 'settings']);
  await expect(page.getByRole('link', { name: 'categories', exact: true })).toHaveAttribute(
    'href',
    'https://github.com/owner/supertool/pull/196/files#diff-665b38eee73f738032db5f0674f551ab5927b5c97583c4ebec60e27cca8bb527',
  );
});

test('opens the quiet #219 and goes back to the open quiet line', async ({ page }) => {
  const scroll = await openScrolledQuietLine(page);

  await openQuiet(page);
  await page.getByRole('link', { name: BACK }).click();
  await expectOpenQuietLine(page, scroll);

  await openQuiet(page);
  await page.goBack();
  await expectOpenQuietLine(page, scroll);
});

test('says that an item is not known', async ({ page }) => {
  await page.goto('/owner/supertool/999');

  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Docket does not know supertool #999',
  );
  await expect(page.getByRole('link', { name: BACK })).toBeVisible();
});

test('shows a hidden character of the address as its code, also in the title of the tab', async ({
  page,
}) => {
  await page.goto('/owner/super%E2%80%AEtool/229');

  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Docket does not know superU+202Etool #229',
  );
  await expect(page).toHaveTitle('Docket: superU+202Etool #229');
});

WIDTH_LIST.forEach(({ width, contentWidth }) => {
  test(`is ${contentWidth} px wide in a window of ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(ITEM_PATH);
    await expect(page.getByRole('heading', { level: 1, name: CARD_NAME })).toBeVisible();

    const box = await page.getByRole('main').boundingBox();

    expect(box?.width).toBe(contentWidth);
  });
});

/** The page of #229, scrolled to its last text. */
const openAtItsEnd = async (page: Page, width: number): Promise<void> => {
  await page.setViewportSize({ width, height: 900 });
  await page.goto(ITEM_PATH);
  await expect(getApproveButton(page)).toBeInViewport({ ratio: WHOLE });

  await page.getByRole('link', { name: DIFF }).scrollIntoViewIfNeeded();
  await page.mouse.wheel(TOP, PAST_THE_END);
  await expect(page.getByRole('link', { name: DIFF })).toBeInViewport({ ratio: WHOLE });
};

test('keeps the panel in view beside the diff until the end of #229', async ({ page }) => {
  await openAtItsEnd(page, WIDE);

  await expect(getApproveButton(page)).toBeInViewport({ ratio: WHOLE });
  await expect(page.getByText(EXPLANATION)).toBeInViewport({ ratio: WHOLE });
});

test('has the last text of #229 above the bar on a phone', async ({ page }) => {
  await openAtItsEnd(page, PHONE);
  const link = await page.getByRole('link', { name: DIFF }).boundingBox();
  const bar = await getApproveButton(page).locator('..').boundingBox();

  expect((link?.y ?? NaN) + (link?.height ?? NaN)).toBeLessThanOrEqual(bar?.y ?? NaN);
  await expect(getApproveButton(page)).toBeInViewport({ ratio: WHOLE });
  await expect(page.getByText(EXPLANATION)).toBeHidden();
});
