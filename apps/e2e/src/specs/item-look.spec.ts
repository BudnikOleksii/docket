import { AxeBuilder } from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

import { ITEM_LOOK_LIST } from '../constants/item-page';
import { RECORDED_NOW, RECORDED_TIME_ZONE } from '../constants/queue-page';

ITEM_LOOK_LIST.forEach(({ theme, language, viewport, name }) => {
  const { code, locale, path, title, folded } = language;

  test.describe(`the page ${path}, ${theme}, ${code}, ${viewport.width} px`, () => {
    test.use({ colorScheme: theme, locale, viewport, timezoneId: RECORDED_TIME_ZONE });

    test('has no barrier and looks as it was approved', async ({ page }) => {
      await page.clock.setFixedTime(RECORDED_NOW);
      await page.goto(path);

      await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
      await expect(page).toHaveScreenshot(`${name}.png`);

      if (folded !== null) {
        await page.getByRole('button', { name: folded }).click();
      }

      const { violations } = await new AxeBuilder({ page }).analyze();

      expect(violations).toEqual([]);

      const contentWidth = await page.evaluate(() => document.documentElement.scrollWidth);

      expect(contentWidth).toBeLessThanOrEqual(viewport.width);
    });
  });
});
