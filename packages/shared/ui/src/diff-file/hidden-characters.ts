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
const LINE_BREAK = '\n';
const CODE_PREFIX = 'U+';
const HEX_RADIX = 16;
const MINIMAL_CODE_LENGTH = 4;
const FIRST = 0;
const NO_CHARACTER = 0;

const formatCode = (character: string): string => {
  const code = character.codePointAt(FIRST)?.toString(HEX_RADIX) ?? '';

  return `${CODE_PREFIX}${code.toUpperCase().padStart(MINIMAL_CODE_LENGTH, '0')}`;
};

/** The hidden characters themselves are in no part, only their codes. */
export const splitAtHiddenCharacters = (text: string): TextPart[] => {
  const partList: TextPart[] = [];
  let start = FIRST;

  for (const match of text.matchAll(HIDDEN_CHARACTER_PATTERN)) {
    const [character] = match;
    partList.push(
      { start, text: text.slice(start, match.index), isHidden: false },
      { start: match.index, text: formatCode(character), isHidden: true },
    );
    start = match.index + character.length;
  }

  partList.push({ start, text: text.slice(start), isHidden: false });

  return partList.filter((part) => part.text !== '');
};

/** A line break separates the lines of a diff and does not count there. In a path it does. */
export const getHiddenCharacterCount = ({ path, previousPath, diff }: FileTexts): number =>
  [path, previousPath ?? '', ...(diff ?? '').split(LINE_BREAK)].reduce(
    (sum, text) => sum + [...text.matchAll(HIDDEN_CHARACTER_PATTERN)].length,
    NO_CHARACTER,
  );
