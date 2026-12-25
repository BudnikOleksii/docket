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

interface ReaderState {
  hunkList: DiffHunk[];
  oldNumber: number;
  newNumber: number;
}

const HUNK_PATTERN =
  /^@@ -(?<oldStart>\d+)(?:,\d+)? \+(?<newStart>\d+)(?:,(?<newCount>\d+))? @@ ?(?<context>.*)$/su;
const LINE_BREAK = '\n';
const NO_LINES = '0';
const LAST_INDEX = -1;
const EMPTY_LENGTH = 0;
const SIGN_LENGTH = 1;
const NEXT = 1;
const INITIAL_STATE: ReaderState = { hunkList: [], oldNumber: 0, newNumber: 0 };
const NO_NEWLINE_SIGN = '\\';
const KIND_BY_SIGN: Partial<Record<string, DiffLineKind>> = {
  '+': DIFF_LINE_KIND.Added,
  '-': DIFF_LINE_KIND.Deleted,
  ' ': DIFF_LINE_KIND.Unchanged,
  // Some tools drop the space of an empty unchanged line.
  '': DIFF_LINE_KIND.Unchanged,
};

const startHunk = ({ hunkList }: ReaderState, rawLine: string): ReaderState | undefined => {
  const { oldStart, newStart, newCount, context = '' } = HUNK_PATTERN.exec(rawLine)?.groups ?? {};

  return oldStart === undefined || newStart === undefined
    ? undefined
    : {
        hunkList: [
          ...hunkList,
          {
            firstLine: Number(newCount === NO_LINES ? oldStart : newStart),
            context,
            lineList: [],
          },
        ],
        oldNumber: Number(oldStart),
        newNumber: Number(newStart),
      };
};

const readLine = (state: ReaderState, rawLine: string): ReaderState | undefined => {
  const { hunkList, oldNumber, newNumber } = state;
  const lineList = hunkList.at(LAST_INDEX)?.lineList;
  const kind = KIND_BY_SIGN[rawLine.charAt(EMPTY_LENGTH)];

  if (lineList === undefined || kind === undefined) {
    return undefined;
  }

  const isDeleted = kind === DIFF_LINE_KIND.Deleted;
  lineList.push({
    kind,
    number: isDeleted ? oldNumber : newNumber,
    text: rawLine.slice(SIGN_LENGTH),
  });

  return {
    hunkList,
    oldNumber: kind === DIFF_LINE_KIND.Added ? oldNumber : oldNumber + NEXT,
    newNumber: isDeleted ? newNumber : newNumber + NEXT,
  };
};

/**
 * Reads the hunks of one file, as GitHub sends them: without the header of the file. Gives nothing
 * when the text is anything else, because a part of a diff would look like all of it.
 */
export const parseDiff = (diff: string): DiffHunk[] | undefined => {
  let state: ReaderState | undefined = INITIAL_STATE;
  const text = diff.endsWith(LINE_BREAK) ? diff.slice(EMPTY_LENGTH, LAST_INDEX) : diff;

  for (const rawLine of text.split(LINE_BREAK)) {
    const isMark = rawLine.startsWith(NO_NEWLINE_SIGN) && state.hunkList.length > EMPTY_LENGTH;

    if (!isMark) {
      state = startHunk(state, rawLine) ?? readLine(state, rawLine);
    }

    if (state === undefined) {
      return undefined;
    }
  }

  return state.hunkList;
};
