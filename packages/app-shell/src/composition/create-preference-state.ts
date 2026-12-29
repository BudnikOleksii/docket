import type { LocaleCode } from '@docket/config/src/i18n/locales';
import { getSupportedLocale, parseLocale } from '@docket/config/src/i18n/locales';
import type { Theme } from '@docket/config/src/theme/theme';
import { DEFAULT_THEME, parseTheme, THEME } from '@docket/config/src/theme/theme';
import type { KeyValueStore } from '@docket/core/src/ports/key-value-store';

/**
 * One key for each choice, so that two tabs do not undo the choice of each other. The script in
 * `apps/web/index.html` reads the theme under the same key before the app starts.
 */
const STORAGE_KEY = {
  Theme: 'docket.theme',
  Locale: 'docket.locale',
} as const;

export interface CurrentPreferences {
  theme: Theme;
  locale: LocaleCode;
}

/** The theme and the language of the page, for as long as it is open. */
export interface PreferenceState {
  /** The same object until the next change. */
  getCurrent: () => CurrentPreferences;
  /** Gives the function that ends it. */
  subscribe: (onChange: () => void) => () => void;
  changeTheme: (theme: Theme) => void;
  changeLocale: (locale: LocaleCode) => void;
}

interface CreatePreferenceStateOptions {
  keyValueStore: KeyValueStore;
  /** The languages of the browser, for a user who has not chosen one. */
  languageTagList: readonly string[];
}

const showOnDocument = ({ theme, locale }: CurrentPreferences): void => {
  const { documentElement } = document;
  documentElement.lang = locale;

  if (theme === THEME.System) {
    delete documentElement.dataset['theme'];
  } else {
    documentElement.dataset['theme'] = theme;
  }
};

export const createPreferenceState = ({
  keyValueStore,
  languageTagList,
}: CreatePreferenceStateOptions): PreferenceState => {
  const listenerSet = new Set<() => void>();
  let current: CurrentPreferences = {
    theme: parseTheme(keyValueStore.get(STORAGE_KEY.Theme)) ?? DEFAULT_THEME,
    locale:
      parseLocale(keyValueStore.get(STORAGE_KEY.Locale)) ?? getSupportedLocale(languageTagList),
  };

  const change = (choice: Partial<CurrentPreferences>): void => {
    current = { ...current, ...choice };
    showOnDocument(current);
    listenerSet.forEach((onChange) => {
      onChange();
    });
  };

  showOnDocument(current);

  return {
    getCurrent: () => current,
    subscribe: (onChange) => {
      listenerSet.add(onChange);

      return () => {
        listenerSet.delete(onChange);
      };
    },
    changeTheme: (theme) => {
      keyValueStore.set({ key: STORAGE_KEY.Theme, value: theme });
      change({ theme });
    },
    changeLocale: (locale) => {
      keyValueStore.set({ key: STORAGE_KEY.Locale, value: locale });
      change({ locale });
    },
  };
};
