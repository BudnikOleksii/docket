import { describe, expect, it } from 'vitest';

import {
  checkHasHiddenCharacter,
  formatHiddenCharacters,
  getHiddenCharacterCount,
  splitAtHiddenCharacters,
  splitTextAtHiddenCharacters,
} from './hidden-characters';

const NO_CHARACTER = 0;
const SIX_CHARACTERS = 6;
const CHARACTER_START = 1;
const VISIBLE_TEXT = 'a\tb\u00A0c e\u0301 \u0441\u043B\u043E\u0432\u043E \u05E9\u05DC\u05D5\u05DD';
const EMOJI_LIST = [
  '\u26A0\uFE0F',
  '\u{1F469}\u200D\u{1F4BB}',
  '1\uFE0F\u20E3',
  '\u{1F3F4}\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}',
];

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

describe('the rule for a diff', () => {
  it('marks a part of an emoji and the end of a line', () => {
    expect(getCodeList('\u26A0\uFE0F\r')).toEqual(['U+FE0F', 'U+000D']);
  });
});

describe('splitTextAtHiddenCharacters', () => {
  it.each(['\t', '\n', '\r\n', ...EMOJI_LIST])('has no code for %j', (shown) => {
    const partList = splitTextAtHiddenCharacters(`a${shown}b`);

    expect(partList.map(({ isHidden }) => isHidden)).toEqual([false]);
  });

  it.each([
    { text: 'a\rb', shown: 'aU+000Db' },
    { text: 'a\r\r\nb', shown: 'aU+000D\nb' },
    { text: 'a\n\rb', shown: 'a\nU+000Db' },
    { text: 'a\u200Db', shown: 'aU+200Db' },
    { text: 'a\uFE0F', shown: 'aU+FE0F' },
    { text: '\u{1F469}\u200Dx', shown: '\u{1F469}U+200Dx' },
    { text: '\u{1F3F4}\u{E0061}\u{E007F}', shown: '\u{1F3F4}U+E0061U+E007F' },
    { text: '\u26A0\uFE0F\uFE0F', shown: '\u26A0\uFE0FU+FE0F' },
  ])('has the codes of $shown', ({ text, shown }) => {
    const partList = splitTextAtHiddenCharacters(text);

    expect(partList.map((part) => part.text).join('')).toBe(shown);
    expect(partList.some(({ isHidden }) => isHidden)).toBe(true);
  });

  it('gives the place of each part in the text', () => {
    expect(splitTextAtHiddenCharacters('a\r\nb\u200Bc')).toEqual([
      { start: 0, text: 'a\nb', isHidden: false },
      { start: 4, text: 'U+200B', isHidden: true },
      { start: 5, text: 'c', isHidden: false },
    ]);
  });
});

describe('checkHasHiddenCharacter', () => {
  it.each(['', 'a\tb', 'a\nb', 'a\r\nb', ...EMOJI_LIST])('says no for %j', (text) => {
    expect(checkHasHiddenCharacter(text)).toBe(false);
  });

  it.each(['\u200B', '\uFEFF', 'a\rb', '\r\n\u26A0\uFE0F\u200B'])('says yes for %j', (text) => {
    expect(checkHasHiddenCharacter(text)).toBe(true);
  });
});

describe('formatHiddenCharacters', () => {
  it.each([
    { text: 'a\u202Eb', formatted: 'aU+202Eb' },
    { text: 'a\u200B\u200Bb', formatted: 'aU+200BU+200Bb' },
    { text: 'supertool \u26A0\uFE0F', formatted: 'supertool \u26A0\uFE0F' },
  ])('gives $formatted', ({ text, formatted }) => {
    expect(formatHiddenCharacters(text)).toBe(formatted);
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
