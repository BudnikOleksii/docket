import type { BrowserContext, Page } from '@playwright/test';

import { expect, test } from '@playwright/test';

import { ITEM_PATH } from '../constants/item-page';
import { RECORDED_NOW, RECORDED_TIME_ZONE } from '../constants/queue-page';
import { REPOSITORIES_API_PATTERN, SETTINGS_PATH } from '../constants/settings-page';

const LIGHT_BACKGROUND = 'rgb(245, 246, 248)';
const DARK_BACKGROUND = 'rgb(16, 19, 25)';
const QUEUE_PATH = '/';
const SCRIPT_PATTERN = '**/*.js';
const ENGLISH = 'English';
const UKRAINIAN = 'Українська';
const ENGLISH_QUEUE = '2 wait for you';
const UKRAINIAN_QUEUE = '2 чекають на тебе';

const choose = async (page: Page, name: string): Promise<void> => {
  await page.getByRole('radio', { name, exact: true }).check();
};

const expectChosen = async (page: Page, ...nameList: string[]): Promise<void> => {
  await expect(page.getByRole('radio', { checked: true })).toHaveCount(nameList.length);

  await Promise.all(
    nameList.map(async (name) =>
      expect(page.getByRole('radio', { name, exact: true })).toBeChecked(),
    ),
  );
};

const expectBackground = async (page: Page, color: string): Promise<void> => {
  await expect(page.locator('body')).toHaveCSS('background-color', color);
};

const expectLanguage = async (page: Page, code: string): Promise<void> => {
  await expect(page.locator('html')).toHaveAttribute('lang', code);
};

const goToQueue = async (page: Page, name: string): Promise<void> => {
  await page.getByRole('navigation').getByRole('link', { name, exact: true }).click();
  await expect(page).toHaveURL(QUEUE_PATH);
};

const openItemFromQueue = async (page: Page): Promise<void> => {
  await page.locator(`a[href="${ITEM_PATH}"]`).first().click();
  await expect(page).toHaveURL(ITEM_PATH);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
};

/** The app itself never starts on this page: only what `index.html` does is there. */
const openWithoutScripts = async (context: BrowserContext): Promise<Page> => {
  const page = await context.newPage();
  await page.route(SCRIPT_PATTERN, () => undefined);
  const styles = page.waitForResponse(/\.css$/u);
  await page.goto(QUEUE_PATH, { waitUntil: 'commit' });
  await styles;

  return page;
};

const collectErrors = (page: Page): string[] => {
  const errorList: string[] = [];
  page.on('pageerror', ({ message }) => {
    errorList.push(message);
  });

  return errorList;
};

const openSettings = async (page: Page): Promise<void> => {
  await page.goto(SETTINGS_PATH);
  await expectChosen(page, 'System', ENGLISH);
};

interface OtherScreens {
  queueLink: string;
  queueHeading: string;
  background: string;
  language: string;
}

/** From the settings, without a load of the page. */
const expectOnOtherScreens = async (
  page: Page,
  { queueLink, queueHeading, background, language }: OtherScreens,
): Promise<void> => {
  await goToQueue(page, queueLink);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(queueHeading);
  await expectBackground(page, background);
  await expectLanguage(page, language);

  await openItemFromQueue(page);
  await expectBackground(page, background);
  await expectLanguage(page, language);
};

const expectSystemTheme = async (page: Page): Promise<void> => {
  await expect(page.locator('html')).not.toHaveAttribute('data-theme');
  await expectBackground(page, LIGHT_BACKGROUND);
};

const expectUkrainianQueue = async (page: Page): Promise<void> => {
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(UKRAINIAN_QUEUE);
  await expect(page.getByRole('heading', { name: /Сьогодні/u })).toBeVisible();
  await expectLanguage(page, 'uk');
};

test.use({ locale: 'en-US', timezoneId: RECORDED_TIME_ZONE, colorScheme: 'light' });

test.beforeEach(async ({ context }) => {
  await context.clock.setFixedTime(RECORDED_NOW);
});

test('dark on a light system is on every screen and stays after a reload', async ({ page }) => {
  await openSettings(page);
  await choose(page, 'Dark');
  await expectBackground(page, DARK_BACKGROUND);
  await expectOnOtherScreens(page, {
    queueLink: 'Queue',
    queueHeading: ENGLISH_QUEUE,
    background: DARK_BACKGROUND,
    language: 'en',
  });

  await page.goto(SETTINGS_PATH);
  await page.reload();
  await expectBackground(page, DARK_BACKGROUND);
  await expectChosen(page, 'Dark', ENGLISH);
});

test('the system decides again after a way back', async ({ page }) => {
  await page.goto(SETTINGS_PATH);
  await choose(page, 'Dark');
  await choose(page, 'System');
  await expectSystemTheme(page);

  await page.reload();
  await expectChosen(page, 'System', ENGLISH);
  await expectSystemTheme(page);

  await page.emulateMedia({ colorScheme: 'dark' });
  await expectBackground(page, DARK_BACKGROUND);
});

test('another language is there at once and keeps the focus', async ({ page }) => {
  await page.goto(SETTINGS_PATH);
  await expect(page.getByText('Read 2 minutes ago')).toBeVisible();
  await choose(page, UKRAINIAN);

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Налаштування');
  await expect(page.getByText('Прочитано 2 хвилини тому')).toBeVisible();
  await expect(page).toHaveTitle('Docket: налаштування');
  await expectLanguage(page, 'uk');
  await expect(page.getByRole('radio', { name: UKRAINIAN })).toBeFocused();
});

test('another language is in the queue too and stays after a reload', async ({ page }) => {
  await openSettings(page);
  await choose(page, UKRAINIAN);
  await goToQueue(page, 'Черга');
  await expectUkrainianQueue(page);

  await page.reload();
  await expectUkrainianQueue(page);
});

test('two tabs do not undo the choice of each other', async ({ context, page: first }) => {
  const second = await context.newPage();
  await first.goto(SETTINGS_PATH);
  await second.goto(SETTINGS_PATH);
  await expectChosen(second, 'System', ENGLISH);
  await choose(first, UKRAINIAN);
  await choose(second, 'Dark');

  await Promise.all(
    [first, second].map(async (page) => {
      await page.reload();
      await expectChosen(page, 'Темна', UKRAINIAN);
      await expectBackground(page, DARK_BACKGROUND);
      await expectLanguage(page, 'uk');
    }),
  );
});

[
  { theme: 'purple', locale: 'de' },
  { theme: '', locale: '{' },
].forEach(({ theme, locale }) => {
  test(`the stored texts "${theme}" and "${locale}" count as no choice`, async ({ page }) => {
    const errorList = collectErrors(page);
    await page.goto(SETTINGS_PATH);
    await page.evaluate(
      (stored) => {
        localStorage.setItem('docket.theme', stored.theme);
        localStorage.setItem('docket.locale', stored.locale);
      },
      { theme, locale },
    );
    await page.reload();
    await expectChosen(page, 'System', ENGLISH);
    await expectBackground(page, LIGHT_BACKGROUND);

    await choose(page, 'Dark');
    await page.reload();
    await expectChosen(page, 'Dark', ENGLISH);
    expect(errorList).toEqual([]);
  });
});

const tabToThemes = async (page: Page): Promise<void> => {
  await openSettings(page);
  await expect(page.getByText('Read 2 minutes ago')).toBeVisible();
  await page.getByRole('navigation').getByRole('link', { name: 'Settings', exact: true }).focus();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('radio', { name: 'System' })).toBeFocused();
};

test('the keyboard chooses with an arrow and leaves a group with Tab', async ({ page }) => {
  await tabToThemes(page);
  await page.keyboard.press('ArrowDown');
  const light = page.getByRole('radio', { name: 'Light' });
  await expect(light).toBeFocused();
  await expect(light).toHaveCSS('outline-style', 'solid');
  await expectChosen(page, 'Light', ENGLISH);

  await page.keyboard.press('Tab');
  await expect(page.getByRole('radio', { name: ENGLISH })).toBeFocused();
});

[
  { state: 'has not answered', handle: () => undefined },
  { state: 'answers with an error', handle: { status: 500 } },
  { state: 'has no repository', handle: { json: { isRecorded: false, repositoryList: [] } } },
].forEach(({ state, handle }) => {
  test(`a choice works when the API ${state}`, async ({ page }) => {
    await page.route(REPOSITORIES_API_PATTERN, async (route) => {
      if (typeof handle !== 'function') {
        await route.fulfill(handle);
      }
    });
    await page.goto(SETTINGS_PATH);
    await choose(page, 'Dark');
    await expectBackground(page, DARK_BACKGROUND);
    await choose(page, UKRAINIAN);
    await expectChosen(page, 'Темна', UKRAINIAN);
  });
});

[
  { system: 'light', name: 'Dark', theme: 'dark', background: DARK_BACKGROUND },
  { system: 'dark', name: 'Light', theme: 'light', background: LIGHT_BACKGROUND },
].forEach(({ system, name, theme, background }) => {
  test.describe(`${name} on a system in the ${system} theme`, () => {
    test.use({ colorScheme: system === 'dark' ? 'dark' : 'light' });

    test('stays after a reload', async ({ page }) => {
      await page.goto(SETTINGS_PATH);
      await choose(page, name);
      await page.reload();

      await expectBackground(page, background);
      await expectChosen(page, name, ENGLISH);
    });

    test('is there before the app starts', async ({ context, page }) => {
      await page.goto(SETTINGS_PATH);
      await choose(page, name);
      const waiting = await openWithoutScripts(context);

      await expect(waiting.locator('html')).toHaveAttribute('data-theme', theme);
      await expectBackground(waiting, background);
      await expect(waiting.locator('#root')).toBeEmpty();
    });
  });
});

test('nothing fixes the theme before the app starts without a choice', async ({ context }) => {
  const waiting = await openWithoutScripts(context);

  await expectBackground(waiting, LIGHT_BACKGROUND);
  await expect(waiting.locator('html')).not.toHaveAttribute('data-theme');
});

test.describe('a browser in de-DE', () => {
  test.use({ locale: 'de-DE' });

  test('gets the title of the chosen language', async ({ page }) => {
    await page.goto(SETTINGS_PATH);
    await expect(page).toHaveTitle('Docket: settings');
    await choose(page, UKRAINIAN);
    await expect(page).toHaveTitle('Docket: налаштування');

    await goToQueue(page, 'Черга');
    await expect(page).toHaveTitle('Docket: черга уваги');
  });
});

test.describe('blocked storage', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      ['localStorage', 'sessionStorage'].forEach((name) => {
        Object.defineProperty(globalThis, name, {
          get: () => {
            throw new DOMException('Access is denied', 'SecurityError');
          },
        });
      });
    });
  });

  test('keeps both choices on every screen until the reload', async ({ page }) => {
    const errorList = collectErrors(page);
    await page.goto(SETTINGS_PATH);
    await choose(page, 'Dark');
    await choose(page, UKRAINIAN);

    await expectOnOtherScreens(page, {
      queueLink: 'Черга',
      queueHeading: UKRAINIAN_QUEUE,
      background: DARK_BACKGROUND,
      language: 'uk',
    });

    await page.reload();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expectSystemTheme(page);
    await expectLanguage(page, 'en');
    expect(errorList).toEqual([]);
  });

  test('shows the queue without a choice as always', async ({ page }) => {
    const errorList = collectErrors(page);
    await page.goto(QUEUE_PATH);

    await expect(page.getByRole('heading', { level: 1 })).toHaveText(ENGLISH_QUEUE);
    await expectBackground(page, LIGHT_BACKGROUND);
    expect(errorList).toEqual([]);
  });
});

const openLightWithoutWrites = async (page: Page): Promise<void> => {
  await page.goto(SETTINGS_PATH);
  await choose(page, 'Light');
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('The quota is reached', 'QuotaExceededError');
    };
  });
  await page.reload();
  await expectChosen(page, 'Light', ENGLISH);
};

test('a choice that cannot be written works until the reload, then the stored one is back', async ({
  page,
}) => {
  await openLightWithoutWrites(page);
  await choose(page, 'Dark');
  await goToQueue(page, 'Queue');
  await expectBackground(page, DARK_BACKGROUND);

  await page.goto(SETTINGS_PATH);
  await expectChosen(page, 'Light', ENGLISH);
  await expectBackground(page, LIGHT_BACKGROUND);
});
