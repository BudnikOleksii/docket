const CELL_END = '|';
const ESCAPED_CHARACTER_PATTERN = /\\./gu;
const LETTER = 'x';
const BLANK_PATTERN = /^[ \t]*$/u;
const START = 0;
const ONE_PART = 1;

/** How many cells `marked` finds in the row of a table. It leaves out those that the head has no column for. */
export const getCellCount = (row: string): number => {
  const partList = row.replaceAll(ESCAPED_CHARACTER_PATTERN, LETTER).split(CELL_END);
  const innerPartList = BLANK_PATTERN.test(partList[START] ?? '')
    ? partList.slice(ONE_PART)
    : partList;
  const lastPart = innerPartList.at(-ONE_PART);

  return lastPart !== undefined && BLANK_PATTERN.test(lastPart)
    ? innerPartList.length - ONE_PART
    : innerPartList.length;
};
