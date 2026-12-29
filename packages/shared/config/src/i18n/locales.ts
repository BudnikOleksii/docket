import type { ObjectValuesUnion } from '@docket/core/src/primitives/utility-types/object-values-union';

export const LOCALE_CODE = {
  En: 'en',
  Uk: 'uk',
} as const;

// Keep the shape: scripts/check-i18n-parity.mjs reads this list from the source.
export const LOCALE_CODE_LIST = Object.values(LOCALE_CODE);

export type LocaleCode = ObjectValuesUnion<typeof LOCALE_CODE>;

export const DEFAULT_LOCALE = LOCALE_CODE.En;

/** The first supported language of a list like `navigator.languages`, or the default. */
export const getSupportedLocale = (languageTagList: readonly string[]): LocaleCode => {
  const [supported = DEFAULT_LOCALE] = languageTagList.flatMap((tag) => {
    const [language] = tag.toLowerCase().split('-');

    return LOCALE_CODE_LIST.filter((localeCode) => localeCode === language);
  });

  return supported;
};

/** For a stored text: nothing when Docket does not have such a language. */
export const parseLocale = (text: string | undefined): LocaleCode | undefined =>
  LOCALE_CODE_LIST.find((localeCode) => localeCode === text);
