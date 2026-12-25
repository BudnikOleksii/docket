import { describe, expect, it } from 'vitest';

import { parseDiff } from './parse-diff';

const summarize = (diff: string) =>
  parseDiff(diff)?.map(({ firstLine, context, lineList }) => ({
    firstLine,
    context,
    lineList: lineList.map(({ kind, number, text }) => `${kind} ${number} ${text}`),
  }));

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

  it('keeps white space and an empty line', () => {
    expect(summarize('@@ -1,3 +1,3 @@\n \t a \n\n+  b\n')).toEqual([
      { firstLine: 1, context: '', lineList: ['unchanged 1 \t a ', 'unchanged 2 ', 'added 3   b'] },
    ]);
  });

  it('names the old line for a hunk that only deletes', () => {
    expect(summarize('@@ -7,2 +0,0 @@\n-a\n-b')).toEqual([
      { firstLine: 7, context: '', lineList: ['deleted 7 a', 'deleted 8 b'] },
    ]);
  });

  it.each([
    '',
    'Binary files differ',
    ' a\n@@ -1 +1 @@\n a',
    String.raw`\ No newline`,
    '@@ -1 +1 @@\n a\nunknown',
  ])('reads nothing from "%s"', (diff) => {
    expect(parseDiff(diff)).toBeUndefined();
  });
});
