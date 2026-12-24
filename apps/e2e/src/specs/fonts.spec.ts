import { expect, test } from '@playwright/test';

import { WEB_URL } from '../constants/environment';

const CYRILLIC_FILE_PATTERN = /\/ibm-plex-sans-cyrillic-400-normal[^/]*\.woff2$/u;

test.describe('a browser in uk-UA', () => {
  test.use({ locale: 'uk-UA' });

  test('gets the Cyrillic letters from the app and asks no other origin', async ({ page }) => {
    const originList: string[] = [];

    page.on('request', (request) => {
      originList.push(new URL(request.url()).origin);
    });

    const fontResponsePromise = page.waitForResponse(CYRILLIC_FILE_PATTERN);

    await page.goto('/', { waitUntil: 'networkidle' });

    const fontResponse = await fontResponsePromise;

    expect(fontResponse.ok()).toBe(true);
    expect(new URL(fontResponse.url()).origin).toBe(WEB_URL);
    expect([...new Set(originList)]).toEqual([WEB_URL]);
  });
});
