import type { SettingsScreenProps } from '../src/settings/ui/SettingsScreen';

/** For a page on which nobody chooses a theme or a language. */
export const UNCHANGED_PREFERENCES: Pick<
  SettingsScreenProps,
  'locale' | 'onLocaleChange' | 'onThemeChange' | 'theme'
> = {
  theme: 'system',
  locale: 'en',
  onThemeChange: () => {
    throw new Error('nobody chooses a theme here');
  },
  onLocaleChange: () => {
    throw new Error('nobody chooses a language here');
  },
};
