const THEME_LIST = ['light', 'dark'] as const;
const VIEWPORT_LIST = [
  { width: 1440, height: 900 },
  { width: 412, height: 915 },
] as const;

/** Every combination of theme, language and width in which a page is looked at. */
export const prepareLookList = <Language extends { code: string }>(
  pageName: string,
  languageList: readonly Language[],
) =>
  THEME_LIST.flatMap((theme) =>
    languageList.flatMap((language) =>
      VIEWPORT_LIST.map((viewport) => ({
        theme,
        language,
        viewport,
        name: `${pageName}-${theme}-${language.code}-${viewport.width}`,
      })),
    ),
  );
