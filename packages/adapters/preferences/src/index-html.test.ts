import { JSDOM, VirtualConsole } from 'jsdom';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { StoredPreferences } from '@docket/core/src/ports/preferences';

import { createPreferences } from './create-preferences';

const INDEX_HTML = readFileSync(
  join(import.meta.dirname, '../../../../apps/web/index.html'),
  'utf8',
);
const NOTHING_CHOSEN: StoredPreferences = {};

const refuse = (): never => {
  throw new DOMException('no storage', 'SecurityError');
};

const copyStorage = (target: Window): void => {
  Object.entries(localStorage).forEach(([key, value]) => {
    target.localStorage.setItem(key, value);
  });
};

/** Loads the page of the app on top of what this window has, before the app itself starts. */
const openPage = (prepareStorage: (target: Window) => void = copyStorage) => {
  const errorList: Error[] = [];
  const virtualConsole = new VirtualConsole().on('jsdomError', (error) => {
    errorList.push(error);
  });
  const { window: page } = new JSDOM(INDEX_HTML, {
    url: 'http://localhost/',
    runScripts: 'dangerously',
    virtualConsole,
    beforeParse: (target) => {
      target.name = window.name;
      prepareStorage(target);
    },
  });

  return { theme: page.document.documentElement.dataset['theme'], errorList };
};

const blockStorage = (target: Window): void => {
  Object.defineProperty(target, 'localStorage', { get: refuse });
};

const saveOnlyInTab = (choice: StoredPreferences): void => {
  const writes = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(refuse);
  createPreferences().save(choice);
  writes.mockRestore();
};

/** Writes over the record of the adapter, whatever its key is. */
const spoilRecord = (record: string): void => {
  createPreferences().save({ theme: 'dark' });
  Object.keys(localStorage).forEach((key) => {
    localStorage.setItem(key, record);
  });
};

beforeEach(() => {
  localStorage.clear();
  window.name = '';
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('the page before the app starts', () => {
  it.each([
    { choice: { theme: 'dark' }, expected: 'dark' },
    { choice: { theme: 'light', locale: 'uk' }, expected: 'light' },
    { choice: { theme: 'system' }, expected: undefined },
    { choice: { theme: 'purple' }, expected: undefined },
    { choice: { locale: 'uk' }, expected: undefined },
    { choice: NOTHING_CHOSEN, expected: undefined },
  ])('has the theme $expected for the stored $choice', ({ choice, expected }) => {
    createPreferences().save(choice);

    expect(openPage()).toEqual({ theme: expected, errorList: [] });
  });

  it('follows the system when nothing was ever stored', () => {
    expect(openPage()).toEqual({ theme: undefined, errorList: [] });
  });

  it.each(['{', 'null', '7', '[]', '{"theme":7}'])(
    'follows the system when the record is %s',
    (record) => {
      spoilRecord(record);

      expect(openPage()).toEqual({ theme: undefined, errorList: [] });
    },
  );

  it('takes the choice that only the tab has, also when storage is blocked', () => {
    saveOnlyInTab({ theme: 'dark' });

    expect(openPage()).toEqual({ theme: 'dark', errorList: [] });
    expect(openPage(blockStorage)).toEqual({ theme: 'dark', errorList: [] });
  });

  it.each([
    { stored: 'light', inTab: { theme: 'dark' }, expected: 'dark' },
    { stored: 'dark', inTab: { theme: 'system' }, expected: undefined },
    { stored: 'dark', inTab: { locale: 'uk' }, expected: 'dark' },
  ])('takes $inTab of the tab over the stored $stored', ({ stored, inTab, expected }) => {
    createPreferences().save({ theme: stored });
    saveOnlyInTab(inTab);

    expect(openPage()).toEqual({ theme: expected, errorList: [] });
  });

  it('follows the system when storage is blocked and nothing was chosen', () => {
    window.name = '{"theme":"dark"}';

    expect(openPage(blockStorage)).toEqual({ theme: undefined, errorList: [] });
  });
});
