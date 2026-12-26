import { describe, expect, it } from 'vitest';

import { DIFF_STATE, parseDiff } from './parse-diff';

const ADDED_LINE_PATTERN = /^\+/gmu;
const DELETED_LINE_PATTERN = /^-/gmu;
const NOT_COMPLETE = { state: DIFF_STATE.NotComplete };
const WHOLE_HUNK = '@@ -1 +1,2 @@\n a\n+b';
const SECOND_HUNK = '@@ -8,2 +9 @@\n-c\n d';

const countMatches = (diff: string, pattern: RegExp): number => [...diff.matchAll(pattern)].length;

/** With the counts that GitHub gives for a file with exactly these lines. */
const parseWhole = (diff: string) =>
  parseDiff({
    diff,
    addedCount: countMatches(diff, ADDED_LINE_PATTERN),
    deletedCount: countMatches(diff, DELETED_LINE_PATTERN),
  });

const summarize = (diff: string) => {
  const result = parseWhole(diff);

  return result.state === DIFF_STATE.Complete
    ? result.hunkList.map(({ firstLine, context, lineList }) => ({
        firstLine,
        context,
        lineList: lineList.map(({ kind, number, text }) => `${kind} ${number} ${text}`),
      }))
    : result.state;
};

describe('parseDiff', () => {
  it('numbers a deleted line by the old file and every other one by the new file', () => {
    expect(summarize('@@ -10,3 +10,4 @@ const a\n one\n-two\n+three\n+four\n five')).toEqual([
      {
        firstLine: 10,
        context: 'const a',
        lineList: [
          'unchanged 10 one',
          'deleted 11 two',
          'added 11 three',
          'added 12 four',
          'unchanged 13 five',
        ],
      },
    ]);
  });

  it('takes lines that look like a header of a file or of a hunk as lines', () => {
    expect(
      summarize(
        '@@ -1 +1 @@\n--- x\n+@@ y\n@@ -8,2 +8,2 @@\n a\n-b\n+c\n\\ No newline at end of file',
      ),
    ).toEqual([
      { firstLine: 1, context: '', lineList: ['deleted 1 -- x', 'added 1 @@ y'] },
      {
        firstLine: 8,
        context: '',
        lineList: ['unchanged 8 a', 'deleted 9 b', 'added 9 c'],
      },
    ]);
  });

  it('does not count the mark of a missing line break between two lines', () => {
    expect(summarize('@@ -1 +1 @@\n-a\n\\ No newline at end of file\n+b')).toEqual([
      { firstLine: 1, context: '', lineList: ['deleted 1 a', 'added 1 b'] },
    ]);
  });

  it('keeps white space and an empty line', () => {
    expect(summarize('@@ -1,2 +1,3 @@\n \t a \n\n+  b\n')).toEqual([
      { firstLine: 1, context: '', lineList: ['unchanged 1 \t a ', 'unchanged 2 ', 'added 3   b'] },
    ]);
  });

  it('names the old line for a hunk that only deletes', () => {
    expect(summarize('@@ -7,2 +0,0 @@\n-a\n-b')).toEqual([
      { firstLine: 7, context: '', lineList: ['deleted 7 a', 'deleted 8 b'] },
    ]);
  });

  it.each([null, ''])('finds no diff in "%s"', (diff) => {
    expect(parseDiff({ diff, addedCount: 1, deletedCount: 0 })).toEqual({ state: DIFF_STATE.None });
  });

  it.each([
    ['a cut at a line break inside a hunk', '@@ -1,3 +1,4 @@\n a\n+b\n c'],
    ['a cut right after a line break', '@@ -1,2 +1,3 @@\n a\n+b\n'],
    ['a cut behind the head of a hunk', `${WHOLE_HUNK}\n@@ -8,2 +9 @@`],
    ['a cut in the head of a hunk', `${WHOLE_HUNK}\n@@ -8,2 +`],
    ['one unchanged line too many', `${WHOLE_HUNK}\n c`],
    ['one added line too many', `${WHOLE_HUNK}\n+c`],
    ['one deleted line too many', `${WHOLE_HUNK}\n-c`],
    ['more added and fewer deleted lines than the head says', '@@ -1,2 +1,2 @@\n+a\n+b\n+c\n-d'],
    ['a hunk inside a hunk', `@@ -1,2 +1,3 @@\n a\n${SECOND_HUNK}`],
    ['an unknown line behind a hunk', '@@ -1 +1 @@\n a\nunknown'],
    ['an unknown line in a hunk', '@@ -1,2 +1,2 @@\n a\nunknown'],
    ['another text with the sign of the mark', `${WHOLE_HUNK}\n\\ eval()`],
    ['a text without a hunk', 'Binary files differ'],
    ['a line before the first hunk', ' a\n@@ -1 +1 @@\n a'],
    ['only the mark', String.raw`\ No newline at end of file`],
    ['only a line break', '\n'],
  ])('is not complete with %s', (_name, diff) => {
    expect(parseWhole(diff)).toEqual(NOT_COMPLETE);
  });

  it.each([
    { addedCount: 2, deletedCount: 0 },
    { addedCount: 1, deletedCount: 1 },
    { addedCount: 0, deletedCount: 0 },
  ])(
    'is not complete when the file has $addedCount added and $deletedCount deleted lines',
    (counts) => {
      expect(parseDiff({ diff: WHOLE_HUNK, ...counts })).toEqual(NOT_COMPLETE);
    },
  );

  it('is complete with every hunk that the counts of the file name', () => {
    const result = parseDiff({
      diff: `${WHOLE_HUNK}\n${SECOND_HUNK}`,
      addedCount: 1,
      deletedCount: 1,
    });

    expect(result.state).toBe(DIFF_STATE.Complete);
  });
});
