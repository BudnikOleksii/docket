import { Lexer } from 'marked';
import { describe, expect, it } from 'vitest';

import { getCellCount } from './get-cell-count';

const NO_CELLS = 0;
const FIRST = 1;
const MAX_CELL_COUNT = 8;
const MAX_PART_COUNT = 6;
const RANDOM_ROW_COUNT = 2000;
const MIN_COMPARED_COUNT = 1000;
const SEED = 72;
const MULTIPLIER = 48_271;
const MODULUS = 2_147_483_647;
const PART_LIST = ['|', '|', '|', '\\', String.raw`\\`, '`', ' ', '\t', 'a', '**b**'];
// As the head of a table such a row would open another block, so `marked` cannot be asked.
const OTHER_BLOCK_PATTERN = /^(?: {4}| {0,3}\t| {0,3}```)/u;

const checkIsTableOf = (row: string, cellCount: number): boolean => {
  const [token] = Lexer.lex(`${row}\n${'|---'.repeat(cellCount)}|\n`);

  return token?.type === 'table';
};

const getCellCountOfLibrary = (row: string): number | undefined =>
  Array.from({ length: MAX_CELL_COUNT }, (_item, index) => index + FIRST).find((cellCount) =>
    checkIsTableOf(row, cellCount),
  );

/** The same rows in every run, so that a failure can be repeated. */
const prepareRandomRows = (): string[] => {
  let state = SEED;

  const getRandom = (limit: number): number => {
    state = (state * MULTIPLIER) % MODULUS;

    return state % limit;
  };

  return Array.from({ length: RANDOM_ROW_COUNT }, () =>
    Array.from(
      { length: getRandom(MAX_PART_COUNT) + FIRST },
      () => PART_LIST[getRandom(PART_LIST.length)],
    ).join(''),
  );
};

describe('getCellCount', () => {
  it.each([
    { row: String.raw`| c \| d |`, cellCount: 1 },
    { row: '| `c\\|d` |', cellCount: 1 },
    { row: 'c', cellCount: 1 },
    { row: '| c |', cellCount: 1 },
    { row: String.raw`| c \| d | e |`, cellCount: 2 },
    { row: '| `c\\|d` | e |', cellCount: 2 },
    { row: '| `c|d` |', cellCount: 2 },
    { row: String.raw`| c \\| d |`, cellCount: 2 },
    { row: '| c | |', cellCount: 2 },
    { row: 'c | d', cellCount: 2 },
    { row: '|| c |', cellCount: 2 },
    { row: ' | c | d |\t ', cellCount: 2 },
  ])('finds $cellCount in $row, as the library does', ({ row, cellCount }) => {
    expect(getCellCount(row)).toBe(cellCount);
    expect(getCellCountOfLibrary(row)).toBe(cellCount);
  });

  it('finds none in an empty line', () => {
    expect(getCellCount('')).toBe(NO_CELLS);
  });

  it('finds as many as the library in rows made at random', () => {
    const rowList = prepareRandomRows().filter(
      (row) => getCellCount(row) > NO_CELLS && !OTHER_BLOCK_PATTERN.test(row),
    );

    expect(rowList.length).toBeGreaterThan(MIN_COMPARED_COUNT);
    expect(rowList.filter((row) => getCellCount(row) !== getCellCountOfLibrary(row))).toEqual([]);
  });
});
