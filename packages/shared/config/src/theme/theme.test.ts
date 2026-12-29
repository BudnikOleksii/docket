import { describe, expect, it } from 'vitest';

import { parseTheme } from './theme';

describe('parseTheme', () => {
  it.each(['system', 'light', 'dark'])('knows %s', (text) => {
    expect(parseTheme(text)).toBe(text);
  });

  it.each(['purple', 'Dark', '', undefined])('does not know %s', (text) => {
    expect(parseTheme(text)).toBeUndefined();
  });
});
