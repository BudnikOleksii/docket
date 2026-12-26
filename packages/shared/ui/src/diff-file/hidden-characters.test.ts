import { describe, expect, it } from 'vitest';

import { getHiddenCharacterCount, splitAtHiddenCharacters } from './hidden-characters';

const NO_CHARACTER = 0;
const SIX_CHARACTERS = 6;
const CHARACTER_START = 1;
const VISIBLE_TEXT = 'a\tb\u00A0c e\u0301 \u0441\u043B\u043E\u0432\u043E \u05E9\u05DC\u05D5\u05DD';

const getCodeList = (text: string) =>
  splitAtHiddenCharacters(text)
    .filter(({ isHidden }) => isHidden)
    .map((part) => part.text);

describe('splitAtHiddenCharacters', () => {
  it.each([
    ['\u0000', 'U+0000'],
    ['\u0007', 'U+0007'],
    ['\n', 'U+000A'],
    ['\r', 'U+000D'],
    ['\u001B', 'U+001B'],
    ['\u007F', 'U+007F'],
    ['\u0085', 'U+0085'],
    ['\u00AD', 'U+00AD'],
    ['\u061C', 'U+061C'],
    ['\u200B', 'U+200B'],
    ['\u200C', 'U+200C'],
    ['\u200D', 'U+200D'],
    ['\u200E', 'U+200E'],
    ['\u200F', 'U+200F'],
    ['\u2028', 'U+2028'],
    ['\u2029', 'U+2029'],
    ['\u202A', 'U+202A'],
    ['\u202E', 'U+202E'],
    ['\u2060', 'U+2060'],
    ['\u2066', 'U+2066'],
    ['\u2069', 'U+2069'],
    ['\u3164', 'U+3164'],
    ['\uFE0F', 'U+FE0F'],
    ['\uFEFF', 'U+FEFF'],
    ['\u{E0041}', 'U+E0041'],
  ])('gives the code of %j', (character, code) => {
    expect(splitAtHiddenCharacters(`a${character}b`)).toEqual([
      { start: 0, text: 'a', isHidden: false },
      { start: CHARACTER_START, text: code, isHidden: true },
      { start: CHARACTER_START + character.length, text: 'b', isHidden: false },
    ]);
  });

  it('gives neighbours and characters at both ends one by one', () => {
    expect(getCodeList('\u2066\u2066a\u2069')).toEqual(['U+2066', 'U+2066', 'U+2069']);
  });

  it('leaves a text without a hidden character as it is', () => {
    expect(splitAtHiddenCharacters(VISIBLE_TEXT)).toEqual([
      { start: 0, text: VISIBLE_TEXT, isHidden: false },
    ]);
  });
});

describe('getHiddenCharacterCount', () => {
  it('counts in both paths and in the diff, without its line breaks', () => {
    const count = getHiddenCharacterCount({
      path: 'a\u200B.mjs',
      previousPath: 'b\u200B\n.mjs',
      diff: '@@ -0,0 +1,2 @@ c\u202E\n+d\r\n+\u{E0041}',
    });

    expect(count).toBe(SIX_CHARACTERS);
  });

  it.each([null, '', `@@ -0,0 +1 @@\n+${VISIBLE_TEXT}`])('counts nothing in %j', (diff) => {
    expect(getHiddenCharacterCount({ path: 'a.mjs', previousPath: null, diff })).toBe(NO_CHARACTER);
  });
});
