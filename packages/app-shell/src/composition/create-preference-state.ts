import type { LocaleCode } from '@docket/config/src/i18n/locales';
import { getSupportedLocale, parseLocale } from '@docket/config/src/i18n/locales';
import type { Theme } from '@docket/config/src/theme/theme';
import { DEFAULT_THEME, parseTheme, THEME } from '@docket/config/src/theme/theme';
import type { Preferences } from '@docket/core/src/ports/preferences';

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
  preferences: Preferences;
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
  preferences,
  languageTagList,
}: CreatePreferenceStateOptions): PreferenceState => {
  const stored = preferences.read();
  const listenerSet = new Set<() => void>();
  let current: CurrentPreferences = {
    theme: parseTheme(stored.theme) ?? DEFAULT_THEME,
    locale: parseLocale(stored.locale) ?? getSupportedLocale(languageTagList),
  };

  const change = (choice: Partial<CurrentPreferences>): void => {
    current = { ...current, ...choice };
    showOnDocument(current);
    preferences.save(choice);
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
      change({ theme });
    },
    changeLocale: (locale) => {
      change({ locale });
    },
  };
};
