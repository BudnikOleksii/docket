import type { ObjectValuesUnion } from '@docket/core/src/primitives/utility-types/object-values-union';

export const THEME = {
  /** Follows the system. */
  System: 'system',
  Light: 'light',
  Dark: 'dark',
} as const;

export const THEME_LIST = Object.values(THEME);

export type Theme = ObjectValuesUnion<typeof THEME>;

export const DEFAULT_THEME = THEME.System;

/** For a stored text: nothing when Docket does not have such a theme. */
export const parseTheme = (text: string | undefined): Theme | undefined =>
  THEME_LIST.find((theme) => theme === text);
