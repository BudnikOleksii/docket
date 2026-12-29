import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { KeyValueStore } from '@docket/core/src/ports/key-value-store';

import { createPreferenceState } from './create-preference-state';

const ENGLISH_BROWSER = ['en-US'];
const UKRAINIAN_BROWSER = ['uk-UA', 'en'];

interface StoredPreferences {
  theme?: string;
  locale?: string;
}

const prepareState = (stored: StoredPreferences = {}, languageTagList = ENGLISH_BROWSER) => {
  const textByKey = new Map<string, string | undefined>([
    ['docket.theme', stored.theme],
    ['docket.locale', stored.locale],
  ]);
  const set = vi.fn<KeyValueStore['set']>();
  const state = createPreferenceState({
    keyValueStore: {
      get: (key) => textByKey.get(key) ?? null,
      set,
      remove: () => undefined,
    },
    languageTagList,
  });

  return { state, set };
};

const getDocumentState = () => {
  const { dataset, lang } = document.documentElement;

  return { theme: dataset['theme'], lang };
};

beforeEach(() => {
  delete document.documentElement.dataset['theme'];
  document.documentElement.lang = '';
});

describe('the start', () => {
  it.each<{
    stored: StoredPreferences;
    languageTagList: string[];
    current: { theme: string; locale: string };
    shownTheme: string | undefined;
  }>([
    {
      stored: {},
      languageTagList: ENGLISH_BROWSER,
      current: { theme: 'system', locale: 'en' },
      shownTheme: undefined,
    },
    {
      stored: {},
      languageTagList: UKRAINIAN_BROWSER,
      current: { theme: 'system', locale: 'uk' },
      shownTheme: undefined,
    },
    {
      stored: { theme: 'dark', locale: 'en' },
      languageTagList: UKRAINIAN_BROWSER,
      current: { theme: 'dark', locale: 'en' },
      shownTheme: 'dark',
    },
    {
      stored: { theme: 'light' },
      languageTagList: UKRAINIAN_BROWSER,
      current: { theme: 'light', locale: 'uk' },
      shownTheme: 'light',
    },
    {
      stored: { theme: 'purple', locale: 'de' },
      languageTagList: UKRAINIAN_BROWSER,
      current: { theme: 'system', locale: 'uk' },
      shownTheme: undefined,
    },
  ])(
    'takes $current from $stored and $languageTagList, and saves nothing',
    ({ stored, languageTagList, current, shownTheme }) => {
      const { state, set } = prepareState(stored, languageTagList);

      expect(state.getCurrent()).toEqual(current);
      expect(getDocumentState()).toEqual({ theme: shownTheme, lang: current.locale });
      expect(set).not.toHaveBeenCalled();
    },
  );
});

describe('a change', () => {
  it('of the theme is saved, shown and told, and leaves the language', () => {
    const { state, set } = prepareState({ locale: 'uk' });
    const handleChange = vi.fn<() => void>();
    state.subscribe(handleChange);
    state.changeTheme('dark');

    expect(state.getCurrent()).toEqual({ theme: 'dark', locale: 'uk' });
    expect(getDocumentState()).toEqual({ theme: 'dark', lang: 'uk' });
    expect(set).toHaveBeenCalledExactlyOnceWith({ key: 'docket.theme', value: 'dark' });
    expect(handleChange).toHaveBeenCalledOnce();
  });

  it('back to the system is saved too and frees the page', () => {
    const { state, set } = prepareState({ theme: 'dark' });
    state.changeTheme('system');

    expect(document.documentElement).not.toHaveAttribute('data-theme');
    expect(set).toHaveBeenCalledExactlyOnceWith({ key: 'docket.theme', value: 'system' });
  });

  it('of the language is saved, shown and told, and leaves the theme', () => {
    const { state, set } = prepareState({ theme: 'light' });
    const handleChange = vi.fn<() => void>();
    state.subscribe(handleChange);
    state.changeLocale('uk');

    expect(state.getCurrent()).toEqual({ theme: 'light', locale: 'uk' });
    expect(getDocumentState()).toEqual({ theme: 'light', lang: 'uk' });
    expect(set).toHaveBeenCalledExactlyOnceWith({ key: 'docket.locale', value: 'uk' });
    expect(handleChange).toHaveBeenCalledOnce();
  });

  it('is not told to somebody who has left', () => {
    const { state } = prepareState();
    const handleChange = vi.fn<() => void>();
    const leave = state.subscribe(handleChange);
    leave();
    state.changeTheme('dark');

    expect(handleChange).not.toHaveBeenCalled();
  });

  it('gives the same object until the next one, as React asks for', () => {
    const { state } = prepareState();
    const before = state.getCurrent();

    expect(state.getCurrent()).toBe(before);

    state.changeTheme('dark');

    expect(state.getCurrent()).not.toBe(before);
  });
});
