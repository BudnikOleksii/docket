import { AxeBuilder } from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

import { RECORDED_NOW, RECORDED_TIME_ZONE } from '../constants/queue-page';
import { SETTINGS_LOOK_LIST, SETTINGS_PATH } from '../constants/settings-page';

SETTINGS_LOOK_LIST.forEach(({ theme, language, viewport, name }) => {
  const { code, locale, readAt, connectionNote } = language;

  test.describe(`the settings, ${theme}, ${code}, ${viewport.width} px`, () => {
    test.use({ colorScheme: theme, locale, viewport, timezoneId: RECORDED_TIME_ZONE });

    test('have no barrier and look as they were approved', async ({ page }) => {
      await page.clock.setFixedTime(RECORDED_NOW);
      await page.goto(SETTINGS_PATH);

      await expect(page.getByText(readAt)).toBeVisible();
      await expect(page.getByText(connectionNote)).toBeVisible();

      const { violations } = await new AxeBuilder({ page }).analyze();

      expect(violations).toEqual([]);

      const contentWidth = await page.evaluate(() => document.documentElement.scrollWidth);

      expect(contentWidth).toBeLessThanOrEqual(viewport.width);
      await expect(page).toHaveScreenshot(`${name}.png`);
    });
  });
});
