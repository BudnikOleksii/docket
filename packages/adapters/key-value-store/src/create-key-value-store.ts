import type { KeyValueStore } from '@docket/core/src/ports/key-value-store';

/**
 * `getStorage` is a function, because reading `globalThis.localStorage` throws when the browser
 * blocks it.
 */
export const createKeyValueStore = (getStorage: () => Storage): KeyValueStore => {
  /** What the storage refused. `null` is a removal that failed. */
  const refusedByKey = new Map<string, string | null>();

  const change = (
    { key, value }: { key: string; value: string | null },
    write: (storage: Storage) => void,
  ): void => {
    try {
      write(getStorage());
      refusedByKey.delete(key);
    } catch {
      refusedByKey.set(key, value);
    }
  };

  return {
    get: (key) => {
      const refused = refusedByKey.get(key);

      if (refused !== undefined) {
        return refused;
      }

      try {
        return getStorage().getItem(key);
      } catch {
        return null;
      }
    },
    set: ({ key, value }) => {
      change({ key, value }, (storage) => {
        storage.setItem(key, value);
      });
    },
    remove: (key) => {
      change({ key, value: null }, (storage) => {
        storage.removeItem(key);
      });
    },
  };
};
