import { expect, test } from '@playwright/test';

test('the app reaches the API on its own origin, and the API its database', async ({ page }) => {
  const response = await page.request.get('/api/health');

  expect(response.ok()).toBe(true);
  expect(await response.json()).toEqual({ status: 'ok', database: 'up' });
});

[
  {
    locale: 'en-US',
    language: 'en',
    title: 'Docket: attention queue',
    heading: 'Merged without you',
  },
  {
    locale: 'uk-UA',
    language: 'uk',
    title: 'Docket: черга уваги',
    heading: 'Змерджено без тебе',
  },
  {
    locale: 'de-DE',
    language: 'en',
    title: 'Docket: attention queue',
    heading: 'Merged without you',
  },
].forEach(({ locale, language, title, heading }) => {
  test.describe(`a browser in ${locale}`, () => {
    test.use({ locale });

    test('opens the page in its language', async ({ page }) => {
      await page.goto('/');

      await expect(page).toHaveTitle(title);
      await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
      await expect(page.locator('html')).toHaveAttribute('lang', language);
    });
  });
});
