import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { Preferences, StoredPreferences } from '@docket/core/src/ports/preferences';

import { createPreferenceState } from './create-preference-state';

const ENGLISH_BROWSER = ['en-US'];
const UKRAINIAN_BROWSER = ['uk-UA', 'en'];

const prepareState = (stored: StoredPreferences = {}, languageTagList = ENGLISH_BROWSER) => {
  const save = vi.fn<Preferences['save']>();
  const state = createPreferenceState({
    preferences: { read: () => stored, save },
    languageTagList,
  });

  return { state, save };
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
      const { state, save } = prepareState(stored, languageTagList);

      expect(state.getCurrent()).toEqual(current);
      expect(getDocumentState()).toEqual({ theme: shownTheme, lang: current.locale });
      expect(save).not.toHaveBeenCalled();
    },
  );
});

describe('a change', () => {
  it('of the theme is saved, shown and told, and leaves the language', () => {
    const { state, save } = prepareState({ locale: 'uk' });
    const handleChange = vi.fn<() => void>();
    state.subscribe(handleChange);
    state.changeTheme('dark');

    expect(state.getCurrent()).toEqual({ theme: 'dark', locale: 'uk' });
    expect(getDocumentState()).toEqual({ theme: 'dark', lang: 'uk' });
    expect(save).toHaveBeenCalledExactlyOnceWith({ theme: 'dark' });
    expect(handleChange).toHaveBeenCalledOnce();
  });

  it('back to the system is saved too and frees the page', () => {
    const { state, save } = prepareState({ theme: 'dark' });
    state.changeTheme('system');

    expect(document.documentElement).not.toHaveAttribute('data-theme');
    expect(save).toHaveBeenCalledExactlyOnceWith({ theme: 'system' });
  });

  it('of the language is saved, shown and told, and leaves the theme', () => {
    const { state, save } = prepareState({ theme: 'light' });
    const handleChange = vi.fn<() => void>();
    state.subscribe(handleChange);
    state.changeLocale('uk');

    expect(state.getCurrent()).toEqual({ theme: 'light', locale: 'uk' });
    expect(getDocumentState()).toEqual({ theme: 'light', lang: 'uk' });
    expect(save).toHaveBeenCalledExactlyOnceWith({ locale: 'uk' });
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
