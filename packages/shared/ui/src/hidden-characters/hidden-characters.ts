export interface TextPart {
  /** The place in the text where the part starts. */
  start: number;
  /** A hidden character is given as its code, for example `U+202E`. */
  text: string;
  isHidden: boolean;
}

interface FileTexts {
  path: string;
  previousPath: string | null;
  diff: string | null;
}

// By property and not by a list of codes, so that no character is forgotten.
const HIDDEN_CHARACTER_PATTERN =
  /(?!\t)[\p{Cc}\p{Cf}\p{Default_Ignorable_Code_Point}\u2028\u2029]/gu;
// Stepped over in a text. The compiler refuses the flag `v` in a literal for its target.
// Only the list of Unicode tells a flag from a hidden text in tag characters.
const TEXT_PATTERN = new RegExp(
  String.raw`\r\n|\n|\p{RGI_Emoji}|(?<hidden>${HIDDEN_CHARACTER_PATTERN.source})`,
  'gv',
);
const LINE_BREAK = '\n';
const STORED_LINE_BREAK = '\r\n';
const CODE_PREFIX = 'U+';
const HEX_RADIX = 16;
const MINIMAL_CODE_LENGTH = 4;
const FIRST = 0;
const NO_CHARACTER = 0;

const formatCode = (character: string): string => {
  const code = character.codePointAt(FIRST)?.toString(HEX_RADIX) ?? '';

  return `${CODE_PREFIX}${code.toUpperCase().padStart(MINIMAL_CODE_LENGTH, '0')}`;
};

const findInText = (text: string): RegExpExecArray[] =>
  [...text.matchAll(TEXT_PATTERN)].filter(({ groups }) => groups?.['hidden'] !== undefined);

// Only a text has a line break in such a part; in a diff each one is hidden.
const prepareShownPart = (text: string, start: number, end?: number): TextPart => ({
  start,
  text: text.slice(start, end).replaceAll(STORED_LINE_BREAK, LINE_BREAK),
  isHidden: false,
});

const splitAtMatches = (text: string, matchList: Iterable<RegExpExecArray>): TextPart[] => {
  const partList: TextPart[] = [];
  let start = FIRST;

  for (const match of matchList) {
    const [character] = match;
    partList.push(prepareShownPart(text, start, match.index), {
      start: match.index,
      text: formatCode(character),
      isHidden: true,
    });
    start = match.index + character.length;
  }

  partList.push(prepareShownPart(text, start));

  return partList.filter((part) => part.text !== '');
};

/** For a diff: every hidden character. They themselves are in no part, only their codes. */
export const splitAtHiddenCharacters = (text: string): TextPart[] =>
  splitAtMatches(text, text.matchAll(HIDDEN_CHARACTER_PATTERN));

/**
 * For every other text: a line break and a part of a whole emoji are not hidden.
 * Each line break is given as U+000A.
 */
export const splitTextAtHiddenCharacters = (text: string): TextPart[] =>
  splitAtMatches(text, findInText(text));

/** By the rule for a text, not the one for a diff. */
export const checkHasHiddenCharacter = (text: string): boolean =>
  findInText(text).length > NO_CHARACTER;

/** For a place that can only have plain text: the codes stand there without a mark. */
export const formatHiddenCharacters = (text: string): string =>
  splitTextAtHiddenCharacters(text)
    .map((part) => part.text)
    .join('');

/** A line break separates the lines of a diff and does not count there. In a path it does. */
export const getHiddenCharacterCount = ({ path, previousPath, diff }: FileTexts): number =>
  [path, previousPath ?? '', ...(diff ?? '').split(LINE_BREAK)].reduce(
    (sum, text) => sum + [...text.matchAll(HIDDEN_CHARACTER_PATTERN)].length,
    NO_CHARACTER,
  );
