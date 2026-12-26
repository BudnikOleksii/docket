import type { ObjectValuesUnion } from '@docket/core/src/primitives/utility-types/object-values-union';

export const DIFF_LINE_KIND = {
  Added: 'added',
  Deleted: 'deleted',
  Unchanged: 'unchanged',
} as const;

type DiffLineKind = ObjectValuesUnion<typeof DIFF_LINE_KIND>;

export interface DiffLine {
  kind: DiffLineKind;
  /** The new number; the old one for a deleted line. */
  number: number;
  text: string;
}

export interface DiffHunk {
  firstLine: number;
  /** What Git writes behind the numbers: the function or the heading around the hunk. */
  context: string;
  lineList: DiffLine[];
}

export const DIFF_STATE = {
  None: 'none',
  Complete: 'complete',
  NotComplete: 'notComplete',
} as const;

export type ParsedDiff =
  | { state: typeof DIFF_STATE.None }
  | { state: typeof DIFF_STATE.NotComplete }
  | { state: typeof DIFF_STATE.Complete; hunkList: DiffHunk[] };

export interface FileDiff {
  /** The hunks of one file, as GitHub sends them: without the header of the file. */
  diff: string | null;
  addedCount: number;
  deletedCount: number;
}

interface ReaderState {
  hunkList: DiffHunk[];
  oldNumber: number;
  newNumber: number;
  /** How many lines of the old and of the new file the hunk still needs. */
  oldRestCount: number;
  newRestCount: number;
}

const HUNK_PATTERN =
  /^@@ -(?<oldStart>\d+)(?:,(?<oldCount>\d+))? \+(?<newStart>\d+)(?:,(?<newCount>\d+))? @@ ?(?<context>.*)$/su;
const LINE_BREAK = '\n';
const NO_NEWLINE_MARK = String.raw`\ No newline at end of file`;
const NO_LINES = 0;
const ONE_LINE = 1;
const LAST_INDEX = -1;
const FIRST_INDEX = 0;
const SIGN_LENGTH = 1;
const INITIAL_STATE: ReaderState = {
  hunkList: [],
  oldNumber: 0,
  newNumber: 0,
  oldRestCount: NO_LINES,
  newRestCount: NO_LINES,
};
const KIND_BY_SIGN: Partial<Record<string, DiffLineKind>> = {
  '+': DIFF_LINE_KIND.Added,
  '-': DIFF_LINE_KIND.Deleted,
  ' ': DIFF_LINE_KIND.Unchanged,
  // Some tools drop the space of an empty unchanged line.
  '': DIFF_LINE_KIND.Unchanged,
};

const checkIsHunkRead = ({ oldRestCount, newRestCount }: ReaderState): boolean =>
  oldRestCount === NO_LINES && newRestCount === NO_LINES;

const startHunk = ({ hunkList }: ReaderState, rawLine: string): ReaderState | undefined => {
  const {
    oldStart,
    oldCount = ONE_LINE,
    newStart,
    newCount = ONE_LINE,
    context = '',
  } = HUNK_PATTERN.exec(rawLine)?.groups ?? {};

  if (oldStart === undefined || newStart === undefined) {
    return undefined;
  }

  const newRestCount = Number(newCount);

  return {
    hunkList: [
      ...hunkList,
      {
        firstLine: Number(newRestCount === NO_LINES ? oldStart : newStart),
        context,
        lineList: [],
      },
    ],
    oldNumber: Number(oldStart),
    newNumber: Number(newStart),
    oldRestCount: Number(oldCount),
    newRestCount,
  };
};

const passLine = (state: ReaderState, kind: DiffLineKind): ReaderState => {
  const oldStep = kind === DIFF_LINE_KIND.Added ? NO_LINES : ONE_LINE;
  const newStep = kind === DIFF_LINE_KIND.Deleted ? NO_LINES : ONE_LINE;

  return {
    hunkList: state.hunkList,
    oldNumber: state.oldNumber + oldStep,
    newNumber: state.newNumber + newStep,
    oldRestCount: state.oldRestCount - oldStep,
    newRestCount: state.newRestCount - newStep,
  };
};

const readLine = (state: ReaderState, rawLine: string): ReaderState | undefined => {
  const { hunkList, oldNumber, newNumber } = state;
  const kind = KIND_BY_SIGN[rawLine.charAt(FIRST_INDEX)];

  if (kind === undefined) {
    return undefined;
  }

  hunkList.at(LAST_INDEX)?.lineList.push({
    kind,
    number: kind === DIFF_LINE_KIND.Deleted ? oldNumber : newNumber,
    text: rawLine.slice(SIGN_LENGTH),
  });
  const nextState = passLine(state, kind);

  return nextState.oldRestCount < NO_LINES || nextState.newRestCount < NO_LINES
    ? undefined
    : nextState;
};

const readHunks = (diff: string): DiffHunk[] | undefined => {
  let state: ReaderState | undefined = INITIAL_STATE;
  const text = diff.endsWith(LINE_BREAK) ? diff.slice(FIRST_INDEX, LAST_INDEX) : diff;

  for (const rawLine of text.split(LINE_BREAK)) {
    const isMark = rawLine === NO_NEWLINE_MARK && state.hunkList.length > NO_LINES;

    if (!isMark) {
      state = checkIsHunkRead(state) ? startHunk(state, rawLine) : readLine(state, rawLine);
    }

    if (state === undefined) {
      return undefined;
    }
  }

  return checkIsHunkRead(state) ? state.hunkList : undefined;
};

const countLines = (hunkList: readonly DiffHunk[], lineKind: DiffLineKind): number =>
  hunkList.flatMap(({ lineList }) => lineList).filter(({ kind }) => kind === lineKind).length;

/**
 * A diff is complete only when its lines match the counts of each hunk and of the file: a part of a
 * diff would look like all of it. A cut in the middle of the last line cannot be found.
 */
export const parseDiff = ({ diff, addedCount, deletedCount }: FileDiff): ParsedDiff => {
  if (diff === null || diff === '') {
    return { state: DIFF_STATE.None };
  }

  const hunkList = readHunks(diff);

  return hunkList !== undefined &&
    countLines(hunkList, DIFF_LINE_KIND.Added) === addedCount &&
    countLines(hunkList, DIFF_LINE_KIND.Deleted) === deletedCount
    ? { state: DIFF_STATE.Complete, hunkList }
    : { state: DIFF_STATE.NotComplete };
};
