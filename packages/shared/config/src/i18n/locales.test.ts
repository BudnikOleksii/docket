import { describe, expect, it } from 'vitest';

import { getSupportedLocale, parseLocale } from './locales';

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

describe('parseLocale', () => {
  it.each(['en', 'uk'])('knows %s', (text) => {
    expect(parseLocale(text)).toBe(text);
  });

  it.each(['de', 'uk-UA', '', undefined])('does not know %s', (text) => {
    expect(parseLocale(text)).toBeUndefined();
  });
});
