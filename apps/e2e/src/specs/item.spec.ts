import type { Page } from '@playwright/test';

import { expect, test } from '@playwright/test';

import { ITEM_PATH, REQUIREMENTS_PATH, REQUIREMENTS_TITLE } from '../constants/item-page';
import { RECORDED_NOW, RECORDED_TIME_ZONE } from '../constants/queue-page';

const CARD_NAME = 'Approval needed: 325 lines of agent rules and scripts';
const BACK = 'Back to the queue';
const LOW_WINDOW = { width: 1440, height: 400 };
const QUEUE_SCROLL = 60;
const TOP = 0;
const NOTHING = 0;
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

const openFromQueue = async (page: Page): Promise<void> => {
  await page.getByRole('link', { name: CARD_NAME }).click();
  await expect(page.getByRole('heading', { level: 1, name: CARD_NAME })).toBeVisible();
  await expect(page).toHaveURL(ITEM_PATH);
  await expect.poll(async () => getScroll(page)).toBe(TOP);
};

const expectQueueAsBefore = async (page: Page): Promise<void> => {
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('2 wait for you');
  await expect.poll(async () => getScroll(page)).toBe(QUEUE_SCROLL);
  await expect(page.locator('html')).toHaveAttribute('data-skeletons', '0');
};

test.use({ locale: 'en-US', timezoneId: RECORDED_TIME_ZONE });

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(RECORDED_NOW);
});

test('opens #229 from the queue and goes back to the same place', async ({ page }) => {
  await openScrolledQueue(page);

  await openFromQueue(page);
  await page.getByRole('link', { name: BACK }).click();
  await expectQueueAsBefore(page);

  await openFromQueue(page);
  await page.goBack();
  await expectQueueAsBefore(page);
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

test('shows no requirements on #229, whose review has no story', async ({ page }) => {
  await page.goto(ITEM_PATH);

  await expect(page.getByRole('heading', { level: 1, name: CARD_NAME })).toBeVisible();
  await expect(page.getByText(ID_PATTERN)).toHaveCount(NOTHING);
  await expect(page.getByRole('link', { name: 'Whole review on GitHub' })).toHaveCount(NOTHING);
});

test('says that an item is not known', async ({ page }) => {
  await page.goto('/owner/supertool/999');

  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Docket does not know supertool #999',
  );
  await expect(page.getByRole('link', { name: BACK })).toBeVisible();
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
