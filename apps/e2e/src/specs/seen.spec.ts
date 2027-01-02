import type { Locator, Page } from '@playwright/test';

import { expect } from '@playwright/test';

import { MERGED_PATH } from '../constants/item-page';
import { QUEUE_API_PATTERN, RECORDED_NOW, RECORDED_TIME_ZONE } from '../constants/queue-page';
import { ERROR_ANSWER, expectNothingOfError } from '../fixtures/error-answer';
import { test } from '../fixtures/own-api';

const ROW_PATH = '/owner/supertool/131';
const MARK_PATTERN = '**/api/items/*/*/*/seen/*';
const QUESTIONS_NAME = '10 questions to you, not answered';
const NOT_SAVED = 'The change was not saved. The API does not answer.';
const BACK = 'Back to the queue';
const LOW_WINDOW = { width: 1440, height: 400 };
const QUESTION_COUNT = 10;
const SECOND_CLICK = 2;
const HALF = 2;
const NO_DELAY = 0;
const NOTHING = 0;
const TOP_BAR_ROOM = 100;
const PLACE_BELOW_TOP_BAR = 64;
const NOT_FOUND = 404;
const PLACE_PRECISION = 1;

/** Notes each request that marks. */
const watchMarks = (page: Page): string[] => {
  const methodList: string[] = [];
  page.on('request', (request) => {
    if (['DELETE', 'PUT'].includes(request.method())) {
      methodList.push(request.method());
    }
  });

  return methodList;
};

const getButton = (page: Page, name: string): Locator =>
  page.getByRole('button', { name, exact: true });

const getDay = (page: Page, name: string): Locator =>
  page
    .locator('section')
    .filter({ has: page.getByRole('heading', { level: 3, name }) })
    .last();

const getRow = (page: Page, number: string): Locator =>
  page.getByRole('listitem').filter({ hasText: number });

const getQuietLine = (page: Page, day: string): Locator =>
  getDay(page, day).getByRole('button', { name: /quiet merge/u });

const TODAY = 'Today, December 24';
const YESTERDAY = 'Yesterday, December 23';
const OLD_DAY = 'December 22';
const OLD_DATE = '2026-12-22';

const tabTo = async (page: Page, target: Locator): Promise<void> => {
  await expect(async () => {
    await page.keyboard.press('Tab');

    expect(await target.evaluate((element) => element.matches(':focus'))).toBe(true);
  }).toPass({ intervals: [NO_DELAY] });
};

/** The second click of a double click comes at the same place, after the API has confirmed. */
const clickTwiceSlowly = async (
  page: Page,
  button: Locator,
  waitForResult: () => Promise<void>,
): Promise<void> => {
  await button.scrollIntoViewIfNeeded();
  const box = await button.boundingBox();

  if (box === null) {
    throw new Error('the button is not visible');
  }

  await page.mouse.click(box.x + box.width / HALF, box.y + box.height / HALF);
  await waitForResult();
  await page.mouse.down({ clickCount: SECOND_CLICK });
  await page.mouse.up({ clickCount: SECOND_CLICK });
};

const expectInView = async (target: Locator): Promise<void> => {
  await expect(target).toBeFocused();
  await expect(target).toBeInViewport();
  const isCovered = await target.evaluate((element) => {
    const [line = new DOMRect()] = element.getClientRects();

    return !element.contains(document.elementFromPoint(line.left, line.top));
  });

  expect(isCovered).toBe(false);
};

const getTitle = (page: Page, number: string): Locator =>
  getRow(page, number).getByRole('link').first();

/** One after the other, as a user does it. */
const tickAll = async ([checkbox, ...restList]: Locator[]): Promise<void> => {
  if (checkbox !== undefined) {
    await checkbox.click();
    await expect(checkbox).toBeChecked();
    await tickAll(restList);
  }
};

const markInQueue = async (page: Page, number: string): Promise<void> => {
  await getButton(page, `Seen: ${number}`).click();
  await expect(getButton(page, `Seen: ${number}`)).toHaveCount(NOTHING);
};

const getTop = async (element: Locator): Promise<number> =>
  element.evaluate((node) => node.getBoundingClientRect().top);

const openLowQueue = async (page: Page): Promise<Locator> => {
  await page.setViewportSize(LOW_WINDOW);
  await page.goto('/');
  await getQuietLine(page, TODAY).click();
  const heading = page.getByRole('heading', { name: TODAY });
  await page.mouse.wheel(NOTHING, (await getTop(heading)) - TOP_BAR_ROOM);
  await expect.poll(async () => getTop(heading)).toBeCloseTo(TOP_BAR_ROOM, PLACE_PRECISION);

  return heading;
};

/** Docket has stopped keeping the pull requests of the old day since the queue was loaded. */
const openQueueThatLosesOldDay = async (page: Page): Promise<void> => {
  const [response] = await Promise.all([page.waitForResponse(QUEUE_API_PATTERN), page.goto('/')]);
  const queue = (await response.json()) as { dayList: { date: string }[] };
  const dayList = queue.dayList.filter(({ date }) => date !== OLD_DATE);
  await page.route(QUEUE_API_PATTERN, async (route) => {
    await route.fulfill({ json: { ...queue, dayList } });
  });
  await page.route(MARK_PATTERN, async (route) => {
    await route.fulfill({ status: NOT_FOUND, json: { code: 'ITEM_NOT_KNOWN', repository: null } });
  });
};

test.use({ locale: 'en-US', timezoneId: RECORDED_TIME_ZONE });

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(RECORDED_NOW);
});

test.describe('the 10 questions of #196', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await expect(getRow(page, '#196')).toContainText(`0 / ${QUESTION_COUNT}`);
    await page.getByRole('link', { name: QUESTIONS_NAME }).click();
    await expect(page.getByRole('checkbox')).toHaveCount(QUESTION_COUNT);
    await tickAll(await page.getByRole('checkbox').all());
    await expect(page.getByText(`${QUESTION_COUNT} of ${QUESTION_COUNT} looked at`)).toBeVisible();
    await page.getByRole('link', { name: BACK }).click();
  });

  test('move it into the quiet line, and it comes back without a tick', async ({ page }) => {
    await expect(page.getByRole('link', { name: QUESTIONS_NAME })).toBeHidden();
    await getQuietLine(page, YESTERDAY).click();
    await getButton(page, 'Bring back: #196').click();
    await expect(getRow(page, '#196')).toContainText(`0 / ${QUESTION_COUNT}`);
    await expect(page.getByRole('link', { name: QUESTIONS_NAME })).toBeFocused();

    await page.goto(MERGED_PATH);
    await expect(page.getByRole('checkbox', { checked: false })).toHaveCount(QUESTION_COUNT);
  });
});

test('marks #131 as seen in the queue and brings it back after a reload', async ({ page }) => {
  await page.goto('/');
  const quietLine = getQuietLine(page, OLD_DAY);
  await getButton(page, 'Seen: #131').click();
  await expect(quietLine).toBeFocused();
  await expect(quietLine).toHaveAttribute('aria-expanded', 'false');

  await page.reload();
  await quietLine.click();
  await getButton(page, 'Bring back: #131').click();

  await expect(getTitle(page, '#131')).toBeFocused();
});

test('marks #131 as seen on its page and brings it back', async ({ page }) => {
  await page.goto(ROW_PATH);
  await getButton(page, 'Seen').click();
  await expect(getButton(page, 'Bring back')).toBeFocused();
  await page.reload();
  await getButton(page, 'Bring back').click();
  await expect(getButton(page, 'Seen')).toBeFocused();

  await page.goto('/');
  await expect(getButton(page, 'Seen: #131')).toBeVisible();
});

test('marks a row with the keyboard only', async ({ page }) => {
  await page.goto('/');
  await expect(getButton(page, 'Seen: #226')).toBeVisible();
  await tabTo(page, getButton(page, 'Seen: #226'));
  await page.keyboard.press('Enter');
  await expect(getTitle(page, '#228')).toBeFocused();

  await tabTo(page, getQuietLine(page, TODAY));
  await page.keyboard.press('Enter');
  await tabTo(page, getButton(page, 'Bring back: #226'));
  await page.keyboard.press('Space');
  await expect(getTitle(page, '#226')).toBeFocused();
});

test('ticks a question with the keyboard only', async ({ page }) => {
  await page.goto(MERGED_PATH);
  const checkbox = page.getByRole('checkbox').first();
  await expect(checkbox).toBeVisible();
  await tabTo(page, checkbox);
  await page.keyboard.press('Space');
  await expect(page.getByText(`1 of ${QUESTION_COUNT} looked at`)).toBeVisible();
  await expect(checkbox).toBeFocused();
});

[
  {
    name: 'fast',
    clickTwice: async (_page: Page, button: Locator, waitForResult: () => Promise<void>) => {
      await button.dblclick();
      await waitForResult();
    },
  },
  { name: 'after the confirmation', clickTwice: clickTwiceSlowly },
].forEach(({ name, clickTwice }) => {
  test.describe(`a double click, ${name},`, () => {
    test('on "Seen" of #226 does not mark #228', async ({ page }) => {
      const methodList = watchMarks(page);
      await page.goto('/');
      await clickTwice(page, getButton(page, 'Seen: #226'), async () => {
        await expect(getButton(page, 'Seen: #226')).toHaveCount(NOTHING);
      });
      await page.reload();

      await expect(getButton(page, 'Seen: #228')).toBeVisible();
      expect(methodList).toEqual(['PUT']);
    });

    test('on "Bring back" of #226 leaves #228 seen', async ({ page }) => {
      await page.goto('/');
      await markInQueue(page, '#226');
      await markInQueue(page, '#228');
      await getQuietLine(page, TODAY).click();

      const methodList = watchMarks(page);
      await clickTwice(page, getButton(page, 'Bring back: #226'), async () => {
        await expect(getButton(page, 'Seen: #226')).toBeVisible();
      });

      expect(methodList).toEqual(['DELETE']);
      await page.goto('/');
      await expect(getButton(page, 'Seen: #226')).toBeVisible();
      await expect(getButton(page, 'Seen: #228')).toHaveCount(NOTHING);
    });

    test('on the page of #131 changes it once', async ({ page }) => {
      const methodList = watchMarks(page);
      await page.goto(ROW_PATH);
      await clickTwice(page, getButton(page, 'Seen'), async () => {
        await expect(getButton(page, 'Bring back')).toBeVisible();
      });
      expect(methodList).toEqual(['PUT']);

      await clickTwice(page, getButton(page, 'Bring back'), async () => {
        await expect(getButton(page, 'Seen')).toBeVisible();
      });
      await page.reload();

      await expect(getButton(page, 'Seen')).toBeVisible();
      expect(methodList).toEqual(['PUT', 'DELETE']);
    });
  });
});

test('a double click on a checkbox ticks it and takes the tick back', async ({ page }) => {
  const methodList = watchMarks(page);
  await page.goto(MERGED_PATH);
  await page.getByRole('checkbox').first().dblclick();

  await expect(() => {
    expect(methodList).toEqual(['PUT', 'DELETE']);
  }).toPass();
  await page.reload();
  await expect(page.getByRole('checkbox', { checked: false })).toHaveCount(QUESTION_COUNT);
});

test('does not move what stands above the row in a low window', async ({ page }) => {
  const heading = await openLowQueue(page);

  await getButton(page, 'Seen: #226').click();
  await expectInView(getTitle(page, '#228'));
  expect(await getTop(heading)).toBeCloseTo(TOP_BAR_ROOM, PLACE_PRECISION);

  await getButton(page, 'Bring back: #226').click();
  await expectInView(getTitle(page, '#226'));
});

test('shows the heading below the top bar when nothing of a lower day is left', async ({
  page,
}) => {
  await page.setViewportSize(LOW_WINDOW);
  await openQueueThatLosesOldDay(page);
  const heading = page.getByRole('heading', { name: 'Merged without you' });
  const button = getButton(page, 'Seen: #131');
  await button.scrollIntoViewIfNeeded();
  expect(await getTop(heading)).toBeLessThan(NOTHING);

  await button.click();
  await expect(getDay(page, OLD_DAY)).toHaveCount(NOTHING);
  await expectInView(heading);
  expect(await getTop(heading)).toBeCloseTo(PLACE_BELOW_TOP_BAR, PLACE_PRECISION);
});

test('takes a tick back after an error, and says nothing else of the answer', async ({ page }) => {
  await page.route(MARK_PATTERN, async (route) => route.fulfill(ERROR_ANSWER));
  await page.goto(MERGED_PATH);
  await page.getByRole('checkbox').first().click();

  await expect(page.getByRole('alert')).toHaveText(
    'The change was not saved. The API answered with the error 500.',
  );
  await expect(page.getByText(`0 of ${QUESTION_COUNT} looked at`)).toBeVisible();
  await expectNothingOfError(page);
});

test('takes a tick back when the API does not answer', async ({ page }) => {
  await page.route(MARK_PATTERN, async (route) => route.abort());
  await page.goto(MERGED_PATH);
  const checkbox = page.getByRole('checkbox').first();
  await checkbox.click();

  await expect(page.getByRole('alert')).toHaveText(NOT_SAVED);
  await expect(page.getByText(`0 of ${QUESTION_COUNT} looked at`)).toBeVisible();

  await page.unroute(MARK_PATTERN);
  await checkbox.click();
  await expect(page.getByRole('alert')).toBeHidden();
  await expect(page.getByText(`1 of ${QUESTION_COUNT} looked at`)).toBeVisible();
});
