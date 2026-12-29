import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createKeyValueStore } from './create-key-value-store';
import { localStore } from './stores';

const KEY = 'color';
const OTHER_KEY = 'size';

const refuse = (): never => {
  throw new DOMException('no storage', 'SecurityError');
};

const openPage = () => createKeyValueStore(() => localStorage);

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('with storage', () => {
  it('has no value when nothing is stored', () => {
    expect(openPage().get(KEY)).toBeNull();
  });

  it('gives a value to the next page, as the same text', () => {
    openPage().set({ key: KEY, value: 'red' });

    expect(openPage().get(KEY)).toBe('red');
    expect(localStorage.getItem(KEY)).toBe('red');
  });

  it('replaces and removes only the value of the key', () => {
    const store = openPage();
    store.set({ key: KEY, value: 'red' });
    store.set({ key: OTHER_KEY, value: 'large' });
    store.set({ key: KEY, value: 'blue' });

    expect(store.get(KEY)).toBe('blue');

    store.remove(KEY);

    expect(store.get(KEY)).toBeNull();
    expect(store.get(OTHER_KEY)).toBe('large');
  });

  it('sees what another tab stored after this one was opened', () => {
    const olderTab = openPage();
    olderTab.set({ key: KEY, value: 'red' });
    openPage().set({ key: KEY, value: 'blue' });

    expect(olderTab.get(KEY)).toBe('blue');
  });
});

describe('without storage', () => {
  it('keeps the values until the page is reloaded when storage throws as soon as it is touched', () => {
    const store = createKeyValueStore(refuse);

    expect(store.get(KEY)).toBeNull();

    store.set({ key: KEY, value: 'red' });
    store.set({ key: OTHER_KEY, value: 'large' });
    store.remove(OTHER_KEY);

    expect(store.get(KEY)).toBe('red');
    expect(store.get(OTHER_KEY)).toBeNull();
    expect(createKeyValueStore(refuse).get(KEY)).toBeNull();
  });

  it('has no value when storage cannot be read', () => {
    localStorage.setItem(KEY, 'red');
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(refuse);

    expect(openPage().get(KEY)).toBeNull();
  });

  it('prefers a value that could not be written to the stored one, until the reload', () => {
    localStorage.setItem(KEY, 'red');
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(refuse);
    const store = openPage();
    store.set({ key: KEY, value: 'blue' });

    expect(store.get(KEY)).toBe('blue');
    expect(openPage().get(KEY)).toBe('red');
  });

  it('has no value after a removal that failed, until the reload', () => {
    localStorage.setItem(KEY, 'red');
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(refuse);
    const store = openPage();
    store.remove(KEY);

    expect(store.get(KEY)).toBeNull();
    expect(openPage().get(KEY)).toBe('red');
  });

  it.each([
    { name: 'write', value: 'green' },
    { name: 'removal', value: null },
  ])('reads the storage again after a $name that works', ({ value }) => {
    const writes = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(refuse);
    const store = openPage();
    store.set({ key: KEY, value: 'blue' });
    writes.mockRestore();

    if (value === null) {
      store.remove(KEY);
    } else {
      store.set({ key: KEY, value });
    }

    expect(store.get(KEY)).toBe(value);

    localStorage.setItem(KEY, 'red');

    expect(store.get(KEY)).toBe('red');
  });
});

describe('localStore', () => {
  it('keeps its values in localStorage', () => {
    localStore.set({ key: KEY, value: 'red' });

    expect(localStorage.getItem(KEY)).toBe('red');
    expect(localStore.get(KEY)).toBe('red');
  });

  it('does not throw when the browser blocks localStorage', () => {
    vi.spyOn(globalThis, 'localStorage', 'get').mockImplementation(refuse);

    expect(localStore.get(KEY)).toBeNull();
  });
});
