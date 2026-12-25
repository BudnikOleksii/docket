import type { ComponentProps } from 'react';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { DiffFile } from './DiffFile';

const PATH = 'scripts/a.mjs';
const FALLBACK = 'There is no diff';
const HTML_LINE = '<b onclick="x()">bold</b>';

const renderFile = (props: Partial<ComponentProps<typeof DiffFile>> = {}) =>
  render(
    <DiffFile
      addedCount={2}
      deletedCount={1}
      diff={'@@ -10,3 +10,4 @@ const a\n one\n-two\n+three\n+four\n five'}
      language="en"
      path={PATH}
      renderHunkTitle={({ firstLine, context }) => `Line ${firstLine}: ${context}`}
      {...props}
    >
      {FALLBACK}
    </DiffFile>,
  );

const getRowList = () =>
  screen
    .getAllByRole('row')
    .map((row) => [...row.querySelectorAll('td')].map(({ textContent }) => textContent));

describe('DiffFile', () => {
  it('shows the path, the counts and each line with its number and its sign', () => {
    renderFile();

    expect(screen.getByRole('heading', { name: `${PATH} +2 −1` })).toBeVisible();
    expect(getRowList()).toEqual([
      ['Line 10: const a'],
      ['10', '', 'one'],
      ['11', '−', 'two'],
      ['11', '+', 'three'],
      ['12', '+', 'four'],
      ['13', '', 'five'],
    ]);
  });

  it('shows both paths of a renamed file, the old one first', () => {
    renderFile({ previousPath: PATH, path: 'docs/b.mjs' });

    expect(screen.getByRole('heading').textContent).toContain('scripts/a.mjs → docs/b.mjs');
  });

  it('shows HTML as text in the language of the lines', () => {
    const { container } = renderFile({ diff: `@@ -0,0 +1 @@\n+${HTML_LINE}` });

    expect(screen.getByText(HTML_LINE)).toHaveAttribute('lang', 'en');
    expect(screen.getByText(PATH).closest('[lang]')).toHaveAttribute('lang', 'en');
    expect(container.querySelector('b')).toBeNull();
  });

  it.each([null, 'Binary files differ'])(
    'shows the path, the counts and the content of the caller for the diff "%s"',
    (diff) => {
      renderFile({ diff });

      expect(screen.getByRole('button', { name: `${PATH} +2 −1` })).toBeVisible();
      expect(screen.getByText(FALLBACK)).toBeVisible();
      expect(screen.queryByRole('row')).not.toBeInTheDocument();
    },
  );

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
