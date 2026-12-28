import { getCellCount } from './get-cell-count';

const LINE_BREAK = '\n';
const FIRST_ROW_LINE = 2;

/** Whether a row has more cells than the head. The tokens of the table do not have these cells. */
export const checkHasExtraCells = (raw: string, headCellCount: number): boolean =>
  raw
    .split(LINE_BREAK)
    .slice(FIRST_ROW_LINE)
    .some((row) => getCellCount(row) > headCellCount);
