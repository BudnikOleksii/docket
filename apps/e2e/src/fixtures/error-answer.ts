import type { Page } from '@playwright/test';

import { expect } from '@playwright/test';

const BODY = {
  message: 'relation "item" does not exist',
  path: 'http://127.0.0.1:5442',
  stack: 'at ItemRepository.find',
};

/** An answer with the status 500 that says more than the page may show. */
export const ERROR_ANSWER = { status: 500, json: BODY };

/** After the message is there. */
export const expectNothingOfError = async (page: Page): Promise<void> => {
  await expect(page.locator('body')).not.toContainText(BODY.message);
  await expect(page.locator('body')).not.toContainText(BODY.path);
  await expect(page.locator('body')).not.toContainText(BODY.stack);
};
