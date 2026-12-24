import { expect, test } from '@playwright/test';

const LIGHT_BACKGROUND = 'rgb(245, 246, 248)';
const DARK_BACKGROUND = 'rgb(16, 19, 25)';

const SYSTEM_THEME_LIST = [
  { system: 'light', background: LIGHT_BACKGROUND },
  { system: 'dark', background: DARK_BACKGROUND },
] as const;

const FIXED_THEME_LIST = [
  { system: 'light', fixed: 'dark', background: DARK_BACKGROUND },
  { system: 'dark', fixed: 'light', background: LIGHT_BACKGROUND },
] as const;

SYSTEM_THEME_LIST.forEach(({ system, background }) => {
  test.describe(`a system in the ${system} theme`, () => {
    test.use({ colorScheme: system });

    test('gives the page the same theme', async ({ page }) => {
      await page.goto('/');

      await expect(page.locator('html')).not.toHaveAttribute('data-theme');
      await expect(page.locator('body')).toHaveCSS('background-color', background);
    });
  });
});

FIXED_THEME_LIST.forEach(({ system, fixed, background }) => {
  test.describe(`a page fixed to ${fixed} on a system in the ${system} theme`, () => {
    test.use({ colorScheme: system });

    test('keeps its own theme', async ({ page }) => {
      await page.goto('/');
      await page.locator('html').evaluate((element, theme) => {
        element.dataset['theme'] = theme;
      }, fixed);

      await expect(page.locator('body')).toHaveCSS('background-color', background);
    });
  });
});
