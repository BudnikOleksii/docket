import type { ComponentProps } from 'react';

import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ItemList } from './ItemList';

type Item = ComponentProps<typeof ItemList>['itemList'][number];

const TEXT = 'The size and its unit stay on one line.';
const NOTE = 'No test shows it.';
const STATUS = 'Готово';
const CLAIM = 'Твердження';
const PATH = 'src/a.ts:4-9';
const URL = 'https://github.com/owner/demo/blob/abc/src/a.ts#L4-L9';
const NAMED_PROOF = 'Показує CI';
const OTHER_PROOF = 'see the PR body';
const TWICE = 2;
const MARKED_PLACE_COUNT = 5;

const LINKED = { id: '1', text: PATH, url: URL, isInListLanguage: true };
const NAMED = { id: '2', text: NAMED_PROOF, url: null, isInListLanguage: false };
const OTHER = { id: '3', text: OTHER_PROOF, url: null, isInListLanguage: true };

const BASE = { id: 'B1', text: TEXT, note: NOTE, status: { label: STATUS, tone: 'good' } } as const;
const PROVEN: Item = { ...BASE, proofList: [LINKED, NAMED, OTHER] };
const CLAIMED: Item = { ...BASE, id: 'A3', note: null, claimLabel: CLAIM };

const renderList = (...itemList: Item[]) => render(<ItemList itemList={itemList} language="en" />);

describe('ItemList', () => {
  it('shows the id, the text, the status, the note and the proofs of each item', () => {
    renderList(PROVEN, CLAIMED);
    const [first, second] = screen.getAllByText(TEXT).map((text) => text.closest('li'));

    expect(first).toHaveTextContent(
      ['B1', TEXT, NOTE, PATH, NAMED_PROOF, OTHER_PROOF, STATUS].join(''),
    );
    expect(second).toHaveTextContent(['A3', TEXT, CLAIM, STATUS].join(''));
  });

  it('links only a proof that has an address', () => {
    renderList(PROVEN);

    expect(screen.getAllByRole('link')).toHaveLength([LINKED].length);
    expect(screen.getByRole('link', { name: PATH })).toHaveAttribute('href', URL);
    expect(screen.getByText(NAMED_PROOF)).toBeVisible();
    expect(screen.getByText(OTHER_PROOF)).toBeVisible();
  });

  it('shows the label of a claim and no proof', () => {
    renderList(CLAIMED);

    expect(screen.getByText(CLAIM)).toBeVisible();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('has nothing in the place of the proofs when there is none', () => {
    renderList({ ...BASE, proofList: [] });

    expect(screen.getByText(TEXT).closest('li')).toHaveTextContent(
      ['B1', TEXT, NOTE, STATUS].join(''),
    );
    expect(within(screen.getByRole('listitem')).queryByRole('list')).not.toBeInTheDocument();
  });

  it('shows a proof that stands twice in one item both times', () => {
    const reportError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    renderList({ ...BASE, proofList: [LINKED, { ...LINKED, id: '2' }] });

    expect(screen.getAllByRole('link', { name: PATH })).toHaveLength(TWICE);
    expect(reportError).not.toHaveBeenCalled();
    reportError.mockRestore();
  });

  it('marks the language of the texts that have it, and of no other', () => {
    renderList(PROVEN, {
      ...CLAIMED,
      text: 'A claim',
      status: { label: 'Незрозуміло', tone: 'waiting' },
    });

    [TEXT, NOTE, PATH, OTHER_PROOF].forEach((text) => {
      expect(screen.getByText(text)).toHaveAttribute('lang', 'en');
    });
    [STATUS, CLAIM, NAMED_PROOF].forEach((text) => {
      expect(screen.getByText(text).closest('[lang]')).toBeNull();
    });
  });

  it('marks a hidden character in each text of an item, and keeps the address', () => {
    renderList({
      ...BASE,
      id: 'B\u200B1',
      text: 'text\u200B',
      note: 'note\u200B',
      proofList: [
        { ...LINKED, text: 'place\u200B' },
        { ...OTHER, text: 'proof\u200B' },
      ],
    });
    const [item] = screen.getAllByRole('listitem');

    expect(item?.textContent).toBe(`BU+200B1textU+200BnoteU+200BplaceU+200BproofU+200B${STATUS}`);
    expect(screen.getAllByText('U+200B')).toHaveLength(MARKED_PLACE_COUNT);
    expect(screen.getByRole('link', { name: 'placeU+200B' })).toHaveAttribute('href', URL);
  });
});
