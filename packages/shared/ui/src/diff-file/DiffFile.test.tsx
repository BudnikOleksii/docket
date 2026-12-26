import type { ComponentProps } from 'react';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { readRecordedFiles } from '../../test/read-recorded-files';
import { DiffFile } from './DiffFile';

const PATH = 'scripts/a.mjs';
const FALLBACK = 'There is no diff';
const NOT_COMPLETE = 'The diff is not complete';
const HTML_LINE = '<b onclick="x()">bold</b>';
const LAST = -1;
const LINE_ROW_LENGTH = 3;
const HIDDEN_CHARACTER_LIST = [
  '\u0007',
  '\r',
  '\u00AD',
  '\u200B',
  '\u2028',
  '\u202E',
  '\u2066',
  '\u2069',
  '\u3164',
  '\u{E0041}',
];
const CODE_PATTERN = /^U\+[\dA-F]{4,6}$/u;

const renderFile = (props: Partial<ComponentProps<typeof DiffFile>> = {}) =>
  render(
    <DiffFile
      addedCount={2}
      deletedCount={1}
      diff={'@@ -10,3 +10,4 @@ const a\n one\n-two\n+three\n+four\n five'}
      getHiddenCharacterNote={(count, isLowerBound) =>
        `${isLowerBound ? 'at least' : 'exactly'} ${count} hidden`
      }
      language="en"
      notCompleteContent={NOT_COMPLETE}
      path={PATH}
      renderHunkTitle={({ firstLine, context }) => (
        <>
          Line {firstLine}
          {context !== null && <i>{context}</i>}
        </>
      )}
      {...props}
    >
      {FALLBACK}
    </DiffFile>,
  );

const getRowList = () =>
  screen
    .getAllByRole('row')
    .map((row) => [...row.querySelectorAll('td')].map(({ textContent }) => textContent));

const getMarkList = () => screen.queryAllByText(CODE_PATTERN).map(({ textContent }) => textContent);

const getHiddenCharacterList = ({ innerHTML }: HTMLElement) =>
  HIDDEN_CHARACTER_LIST.filter((character) => innerHTML.includes(character));

const getHeadText = () => screen.getByRole('heading').textContent;

describe('DiffFile', () => {
  it('shows the path, the counts and each line with its number and its sign', () => {
    renderFile();

    expect(screen.getByRole('heading', { name: `${PATH} +2 −1` })).toBeVisible();
    expect(getRowList()).toEqual([
      ['Line 10const a'],
      ['10', '', 'one'],
      ['11', '−', 'two'],
      ['11', '+', 'three'],
      ['12', '+', 'four'],
      ['13', '', 'five'],
    ]);
  });

  it('gives no context for a hunk without one', () => {
    renderFile({ addedCount: 1, deletedCount: 0, diff: '@@ -0,0 +1 @@\n+a' });

    expect(getRowList()).toEqual([['Line 1'], ['1', '+', 'a']]);
    expect(document.querySelector('i')).toBeNull();
  });

  it('shows both paths of a renamed file, the old one first', () => {
    renderFile({ previousPath: PATH, path: 'docs/b.mjs' });

    expect(getHeadText()).toContain('scripts/a.mjs → docs/b.mjs');
  });

  it('shows HTML as text in the language of the lines', () => {
    const { container } = renderFile({
      addedCount: 1,
      deletedCount: 0,
      diff: `@@ -0,0 +1 @@\n+${HTML_LINE}`,
    });

    expect(screen.getByText(HTML_LINE)).toHaveAttribute('lang', 'en');
    expect(screen.getByText(PATH).closest('[lang]')).toHaveAttribute('lang', 'en');
    expect(container.querySelector('b')).toBeNull();
  });

  it.each([null, ''])(
    'shows the path, the counts and the content of the caller for no diff "%s"',
    (diff) => {
      renderFile({ diff });

      expect(screen.getByRole('button', { name: `${PATH} +2 −1` })).toBeVisible();
      expect(screen.getByText(FALLBACK)).toBeVisible();
      expect(screen.queryByText(NOT_COMPLETE)).not.toBeInTheDocument();
      expect(screen.queryByRole('row')).not.toBeInTheDocument();
    },
  );

  it.each([
    ['is cut at a line break inside a hunk', '@@ -10,3 +10,4 @@\n one\n-two\n+three\n+four'],
    ['is cut between two hunks', '@@ -10,2 +10,2 @@\n one\n-two\n+three'],
    ['does not start with a hunk', 'Binary files differ'],
    [
      'has another line behind a whole hunk',
      '@@ -10,3 +10,4 @@\n one\n-two\n+three\n+four\n five\nunknown',
    ],
  ])('shows no line of a diff that %s', (_name, diff) => {
    renderFile({ diff });

    expect(screen.getByRole('button', { name: `${PATH} +2 −1` })).toBeVisible();
    expect(screen.getByText(NOT_COMPLETE)).toBeVisible();
    expect(screen.queryByText(FALLBACK)).not.toBeInTheDocument();
    expect(screen.queryByRole('row')).not.toBeInTheDocument();
  });

  it('is open at first and folds with the keyboard, its path and counts stay', async () => {
    const user = userEvent.setup();
    renderFile();

    expect(screen.getByText('three')).toBeVisible();

    await user.tab();
    await user.keyboard('{Enter}');

    expect(screen.getByText('three')).not.toBeVisible();
    expect(screen.getByRole('button', { name: `${PATH} +2 −1` })).toBeVisible();
  });
});

describe('a hidden character', () => {
  it.each([
    {
      lineList: ['a\u202Eb', 'c\u2066d\u2069e'],
      textList: ['aU+202Eb', 'cU+2066dU+2069e'],
      codeList: ['U+202E', 'U+2066', 'U+2069'],
    },
    { lineList: ['a\u200Bb'], textList: ['aU+200Bb'], codeList: ['U+200B'] },
    {
      lineList: ['\u00AD\u0007\u2028\u3164\u{E0041}\r'],
      textList: ['U+00ADU+0007U+2028U+3164U+E0041U+000D'],
      codeList: ['U+00AD', 'U+0007', 'U+2028', 'U+3164', 'U+E0041', 'U+000D'],
    },
  ])('is a mark in the lines $textList', ({ lineList, textList, codeList }) => {
    const { container } = renderFile({
      addedCount: lineList.length,
      deletedCount: 0,
      diff: [`@@ -0,0 +1,${lineList.length} @@`, ...lineList.map((line) => `+${line}`)].join('\n'),
    });
    const [, ...rowList] = getRowList();

    expect(rowList.map((cellList) => cellList.at(LAST))).toEqual(textList);
    expect(getMarkList()).toEqual(codeList);
    expect(getHiddenCharacterList(container)).toEqual([]);
  });

  it('is a mark in both paths, in the context of a hunk and in a line', () => {
    const { container } = renderFile({
      path: 'scripts/a\u200B.mjs',
      previousPath: 'scripts/b\u200B.mjs',
      addedCount: 1,
      deletedCount: 0,
      diff: '@@ -0,0 +1 @@ c\u200Bd\n+e\u200Bf',
    });

    expect(getHeadText()).toContain('scripts/bU+200B.mjs → scripts/aU+200B.mjs');
    expect(getRowList()).toEqual([['Line 1cU+200Bd'], ['1', '+', 'eU+200Bf']]);
    expect(getMarkList()).toEqual(['U+200B', 'U+200B', 'U+200B', 'U+200B']);
    expect(getHiddenCharacterList(container)).toEqual([]);
  });

  it('is counted in the head, open and folded', async () => {
    const user = userEvent.setup();
    const name = 'scripts/aU+200B.mjs +2 −0 exactly 3 hidden';
    renderFile({
      path: 'scripts/a\u200B.mjs',
      addedCount: 2,
      deletedCount: 0,
      diff: '@@ -0,0 +1,2 @@\n+a\u202E\n+b\u2066',
    });

    expect(screen.getByRole('button', { name, expanded: true })).toBeVisible();

    await user.click(screen.getByRole('button'));

    expect(screen.getByRole('button', { name, expanded: false })).toBeVisible();
  });

  it.each([
    ['without a diff', null, 'at least 1 hidden'],
    ['with a cut diff', '@@ -0,0 +1,2 @@\n+a\u202E', 'at least 2 hidden'],
  ])('is counted as a lower bound in a file %s', (_name, diff, note) => {
    renderFile({ path: 'scripts/a\u200B.mjs', addedCount: 2, deletedCount: 0, diff });

    expect(getHeadText()).toContain(note);
  });

  it('is also a part of an emoji', () => {
    renderFile({ addedCount: 1, deletedCount: 0, diff: '@@ -0,0 +1 @@\n+\u26A0\uFE0F' });

    expect(getMarkList()).toEqual(['U+FE0F']);
    expect(getHeadText()).toContain('exactly 1 hidden');
  });

  it('is not a tab, a no-break space, an accent or a letter of another alphabet', () => {
    const text = 'a\tb\u00A0c e\u0301 \u0441\u043B\u043E\u0432\u043E \u05E9\u05DC\u05D5\u05DD';
    renderFile({ addedCount: 1, deletedCount: 0, diff: `@@ -0,0 +1 @@\n+${text}` });

    expect(getRowList()).toEqual([['Line 1'], ['1', '+', text]]);
    expect(getMarkList()).toEqual([]);
    expect(getHeadText()).toBe(`${PATH} +1 −0`);
  });
});

describe.each([
  { number: 229, fileCount: 15 },
  { number: 231, fileCount: 12 },
])('the recorded files of #$number', ({ number, fileCount }) => {
  const fileList = readRecordedFiles(number);

  it(`are ${fileCount}`, () => {
    expect(fileList).toHaveLength(fileCount);
  });

  it.each(fileList)(
    'show every line of $filename and no mark',
    ({ filename, additions, deletions, patch }) => {
      renderFile({
        path: filename,
        addedCount: additions,
        deletedCount: deletions,
        diff: patch,
      });
      const rowList = getRowList()
        .filter(({ length }) => length === LINE_ROW_LENGTH)
        .map(([, sign, text]) => `${sign?.replace('−', '-') || ' '}${text}`);

      expect(rowList).toEqual(patch.split('\n').filter((line) => !line.startsWith('@@ -')));
      expect(getHeadText()).not.toContain('hidden');
    },
  );
});
