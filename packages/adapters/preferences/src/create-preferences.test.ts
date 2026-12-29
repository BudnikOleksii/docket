import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createPreferences } from './create-preferences';

const RECORD_KEY = 'docket.preferences';

const getStored = (): unknown => JSON.parse(localStorage.getItem(RECORD_KEY) ?? 'null');

const refuse = (): never => {
  throw new DOMException('no storage', 'SecurityError');
};

const refuseWrites = () => vi.spyOn(Storage.prototype, 'setItem').mockImplementation(refuse);

beforeEach(() => {
  localStorage.clear();
  window.name = '';
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('with storage', () => {
  it('has no choice when nothing is stored', () => {
    expect(createPreferences().read()).toEqual({});
  });

  it('gives a saved choice to the next page', () => {
    createPreferences().save({ theme: 'dark' });

    expect(createPreferences().read()).toEqual({ theme: 'dark' });
    expect(window.name).toBe('');
  });

  it('keeps the choice of the other kind and replaces its own', () => {
    const preferences = createPreferences();
    preferences.save({ theme: 'dark' });
    preferences.save({ locale: 'uk' });
    preferences.save({ theme: 'system' });

    expect(preferences.read()).toEqual({ theme: 'system', locale: 'uk' });
  });

  it('keeps what another tab stored after this one was opened', () => {
    const olderTab = createPreferences();
    olderTab.read();
    createPreferences().save({ locale: 'uk' });
    olderTab.save({ theme: 'dark' });

    expect(getStored()).toEqual({ theme: 'dark', locale: 'uk' });
  });

  it.each(['{', '', 'null', '7', '"dark"', '[]', '{"theme":7,"locale":null}'])(
    'takes the stored record %s for no choice, and writes over it',
    (record) => {
      localStorage.setItem(RECORD_KEY, record);
      const preferences = createPreferences();

      expect(preferences.read()).toEqual({});

      preferences.save({ theme: 'light' });

      expect(getStored()).toEqual({ theme: 'light' });
    },
  );

  it('leaves alone a name of the window that it did not write', () => {
    window.name = '{"theme":"dark"}';
    const preferences = createPreferences();

    expect(preferences.read()).toEqual({});

    preferences.save({ theme: 'light' });

    expect(window.name).toBe('{"theme":"dark"}');
  });
});

describe('without storage', () => {
  it('keeps both choices in the tab when storage throws as soon as it is touched', () => {
    vi.spyOn(globalThis, 'localStorage', 'get').mockImplementation(refuse);

    expect(createPreferences().read()).toEqual({});

    createPreferences().save({ theme: 'dark' });
    createPreferences().save({ locale: 'uk' });

    expect(createPreferences().read()).toEqual({ theme: 'dark', locale: 'uk' });
  });

  it('has no choice when storage cannot be read', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(refuse);

    expect(createPreferences().read()).toEqual({});
  });

  it('prefers a choice that could not be written to the older stored one', () => {
    createPreferences().save({ theme: 'light', locale: 'uk' });
    refuseWrites();
    createPreferences().save({ theme: 'dark' });

    expect(getStored()).toEqual({ theme: 'light', locale: 'uk' });
    expect(createPreferences().read()).toEqual({ theme: 'dark', locale: 'uk' });
  });

  it('empties the copy in the tab with the next write that works, and stores both', () => {
    const writes = refuseWrites();
    createPreferences().save({ theme: 'dark' });
    writes.mockRestore();
    createPreferences().save({ locale: 'uk' });

    expect(window.name).toBe('');
    expect(getStored()).toEqual({ theme: 'dark', locale: 'uk' });
  });
});
