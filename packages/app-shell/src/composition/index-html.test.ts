import { JSDOM, VirtualConsole } from 'jsdom';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { createKeyValueStore } from '@docket/adapter-key-value-store/src/create-key-value-store';
import type { LocaleCode } from '@docket/config/src/i18n/locales';
import type { Theme } from '@docket/config/src/theme/theme';

import { createPreferenceState } from './create-preference-state';

const INDEX_HTML = readFileSync(
  join(import.meta.dirname, '../../../../apps/web/index.html'),
  'utf8',
);

type StoredTexts = Record<string, string>;

const refuse = (): never => {
  throw new DOMException('no storage', 'SecurityError');
};

/** What the app leaves in the browser after these choices, with the real adapter. */
const getStoredAfter = ({ theme, locale }: { theme?: Theme; locale?: LocaleCode }): StoredTexts => {
  const { window: page } = new JSDOM('', { url: 'http://localhost/' });
  const state = createPreferenceState({
    keyValueStore: createKeyValueStore(() => page.localStorage),
    languageTagList: ['en'],
  });

  if (theme !== undefined) {
    state.changeTheme(theme);
  }

  if (locale !== undefined) {
    state.changeLocale(locale);
  }

  return { ...page.localStorage };
};

/** Loads the page of the app, before the app itself starts. */
const openPage = (prepareStorage: (target: Window) => void) => {
  const errorList: Error[] = [];
  const virtualConsole = new VirtualConsole().on('jsdomError', (error) => {
    errorList.push(error);
  });
  const { window: page } = new JSDOM(INDEX_HTML, {
    url: 'http://localhost/',
    runScripts: 'dangerously',
    virtualConsole,
    beforeParse: prepareStorage,
  });

  return { theme: page.document.documentElement.dataset['theme'], errorList };
};

const openPageWith = (stored: StoredTexts) =>
  openPage((target) => {
    Object.entries(stored).forEach(([key, value]) => {
      target.localStorage.setItem(key, value);
    });
  });

describe('the page before the app starts', () => {
  it.each<{ choice: { theme?: Theme; locale?: LocaleCode }; expected: string | undefined }>([
    { choice: { theme: 'dark' }, expected: 'dark' },
    { choice: { theme: 'light', locale: 'uk' }, expected: 'light' },
    { choice: { theme: 'system' }, expected: undefined },
    { choice: { locale: 'uk' }, expected: undefined },
    { choice: {}, expected: undefined },
  ])('has the theme $expected for the choice $choice', ({ choice, expected }) => {
    expect(openPageWith(getStoredAfter(choice))).toEqual({ theme: expected, errorList: [] });
  });

  it.each(['purple', 'Dark', '', '{"theme":"dark"}'])(
    'follows the system when the stored theme is %j',
    (text) => {
      const stored = Object.fromEntries(
        Object.keys(getStoredAfter({ theme: 'dark' })).map((key) => [key, text]),
      );

      expect(openPageWith(stored)).toEqual({ theme: undefined, errorList: [] });
    },
  );

  it('follows the system when storage is blocked', () => {
    const page = openPage((target) => {
      Object.defineProperty(target, 'localStorage', { get: refuse });
    });

    expect(page).toEqual({ theme: undefined, errorList: [] });
  });
});
