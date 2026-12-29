import type { Preferences, StoredPreferences } from '@docket/core/src/ports/preferences';

/** The script in `apps/web/index.html` reads the same key and prefix before the app starts. */
const RECORD_KEY = 'docket.preferences';
const TAB_PREFIX = `${RECORD_KEY}:`;
const EMPTY_RECORD = 'null';

const parseRecord = (record: string): StoredPreferences => {
  const value: unknown = JSON.parse(record);

  if (typeof value !== 'object' || value === null) {
    return {};
  }

  return {
    ...('theme' in value && typeof value.theme === 'string' && { theme: value.theme }),
    ...('locale' in value && typeof value.locale === 'string' && { locale: value.locale }),
  };
};

/** Storage throws on its first touch when the browser blocks it. */
const readRecord = (getRecord: () => string | null): StoredPreferences => {
  try {
    return parseRecord(getRecord() ?? EMPTY_RECORD);
  } catch {
    return {};
  }
};

const readStored = (): StoredPreferences => readRecord(() => localStorage.getItem(RECORD_KEY));

const checkHasTabCopy = (): boolean => window.name.startsWith(TAB_PREFIX);

/** Only the choices that could not be stored, so that they hide nothing newer of the other kind. */
const readTabCopy = (): StoredPreferences =>
  readRecord(() => (checkHasTabCopy() ? window.name.slice(TAB_PREFIX.length) : null));

/**
 * One record in `localStorage`. The name of the window is no storage: it belongs to the tab and is
 * still there after a reload, so it keeps what could not be stored.
 */
export const createPreferences = (): Preferences => ({
  read: () => ({ ...readStored(), ...readTabCopy() }),
  save: (choice) => {
    const notStored = { ...readTabCopy(), ...choice };

    try {
      localStorage.setItem(RECORD_KEY, JSON.stringify({ ...readStored(), ...notStored }));
    } catch {
      window.name = `${TAB_PREFIX}${JSON.stringify(notStored)}`;

      return;
    }

    if (checkHasTabCopy()) {
      window.name = '';
    }
  },
});
