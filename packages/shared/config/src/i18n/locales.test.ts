import { describe, expect, it } from 'vitest';

import { getSupportedLocale } from './locales';

describe('getSupportedLocale', () => {
  it.each([
    [['uk-UA', 'en'], 'uk'],
    [['de', 'UK'], 'uk'],
    [['en-GB', 'uk'], 'en'],
    [['de-DE'], 'en'],
    [[], 'en'],
  ])('takes from %j the locale %s', (languageTagList, expected) => {
    expect(getSupportedLocale(languageTagList)).toBe(expected);
  });
});
