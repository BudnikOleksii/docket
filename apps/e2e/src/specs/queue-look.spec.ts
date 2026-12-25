import { AxeBuilder } from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

import { LOOK_LIST, RECORDED_NOW, RECORDED_TIME_ZONE } from '../constants/queue-page';

LOOK_LIST.forEach(({ theme, language, viewport, name }) => {
  const { code, locale, title, quietLine } = language;

  test.describe(`the queue, ${theme}, ${code}, ${viewport.width} px`, () => {
    test.use({ colorScheme: theme, locale, viewport, timezoneId: RECORDED_TIME_ZONE });

    test('has no barrier and looks as it was approved', async ({ page }) => {
      await page.clock.setFixedTime(RECORDED_NOW);
      await page.goto('/');
      await page.getByRole('button', { name: quietLine }).click();

      await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();

      const { violations } = await new AxeBuilder({ page }).analyze();

      expect(violations).toEqual([]);

      const contentWidth = await page.evaluate(() => document.documentElement.scrollWidth);

      expect(contentWidth).toBeLessThanOrEqual(viewport.width);
      await expect(page).toHaveScreenshot(`${name}.png`, { fullPage: true });
    });
  });
});
