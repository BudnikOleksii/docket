import { expect, test } from '@playwright/test';

test('the app reaches the API on its own origin, and the API its database', async ({ page }) => {
  const response = await page.request.get('/api/health');

  expect(response.ok()).toBe(true);
  expect(await response.json()).toEqual({ status: 'ok', database: 'up' });
});

[
  { locale: 'en-US', language: 'en', description: 'Nothing is here yet.' },
  { locale: 'uk-UA', language: 'uk', description: 'Тут поки нічого немає.' },
].forEach(({ locale, language, description }) => {
  test.describe(`a browser in ${locale}`, () => {
    test.use({ locale });

    test('opens the page in its language', async ({ page }) => {
      await page.goto('/');

      await expect(page.getByRole('heading', { name: 'Docket' })).toBeVisible();
      await expect(page.getByText(description)).toBeVisible();
      await expect(page.locator('html')).toHaveAttribute('lang', language);
    });
  });
});
