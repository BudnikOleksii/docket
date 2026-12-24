import { expect, test } from '@playwright/test';

test('the app opens and reaches the API on the same origin', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Docket' })).toBeVisible();

  const response = await page.request.get('/api/health');
  expect(response.ok()).toBe(true);
  expect(await response.json()).toMatchObject({ status: 'ok' });
});
