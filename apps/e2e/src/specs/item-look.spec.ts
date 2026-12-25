import { AxeBuilder } from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

import { ITEM_LOOK_LIST, ITEM_PATH } from '../constants/item-page';
import { RECORDED_NOW, RECORDED_TIME_ZONE } from '../constants/queue-page';

ITEM_LOOK_LIST.forEach(({ theme, language, viewport, name }) => {
  const { code, locale, title, tests } = language;

  test.describe(`the page of #229, ${theme}, ${code}, ${viewport.width} px`, () => {
    test.use({ colorScheme: theme, locale, viewport, timezoneId: RECORDED_TIME_ZONE });

    test('has no barrier and looks as it was approved', async ({ page }) => {
      await page.clock.setFixedTime(RECORDED_NOW);
      await page.goto(ITEM_PATH);

      await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
      await expect(page).toHaveScreenshot(`${name}.png`);

      await page.getByRole('button', { name: tests }).click();

      const { violations } = await new AxeBuilder({ page }).analyze();

      expect(violations).toEqual([]);

      const contentWidth = await page.evaluate(() => document.documentElement.scrollWidth);

      expect(contentWidth).toBeLessThanOrEqual(viewport.width);
    });
  });
});
