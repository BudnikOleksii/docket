import { render, screen, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import type { MarkdownTextProps } from './MarkdownText';

import { MarkdownText } from './MarkdownText';
import classes from './MarkdownText.module.scss';

const START_LEVEL = 3;
const PAIR = 2;
const DANGEROUS_LINE =
  '[c](javascript:alert(1)) <script>alert(1)</script> <img src="x" onerror="alert(1)">';

const renderText = (
  text: string,
  startHeadingLevel: MarkdownTextProps['startHeadingLevel'] = START_LEVEL,
): HTMLElement => {
  const { container } = render(<MarkdownText startHeadingLevel={startHeadingLevel} text={text} />);

  return container;
};

const getHeadingList = () =>
  screen.queryAllByRole('heading').map(({ tagName, textContent }) => `${tagName} ${textContent}`);

describe('MarkdownText', () => {
  describe('paragraphs', () => {
    it('shows each paragraph as one, with the marks and links of a line', () => {
      const container = renderText('**a** and *b*\n\n`c` [d](https://a.example/d) ~~e~~');
      const paragraphList = [...container.querySelectorAll('p')];

      expect(paragraphList.map(({ textContent }) => textContent)).toEqual(['a and b', 'c d ~~e~~']);
      expect(screen.getByText('a').tagName).toBe('STRONG');
      expect(screen.getByText('b').tagName).toBe('EM');
      expect(screen.getByText('c').tagName).toBe('CODE');
      expect(screen.getByRole('link', { name: 'd' })).toHaveAttribute(
        'href',
        'https://a.example/d',
      );
    });

    it.each(['one\ntwo', 'one  \ntwo', 'one\\\ntwo'])('starts a new line in %j', (text) => {
      const paragraph = renderText(text).querySelector('p');

      expect(paragraph?.innerHTML).toBe('one<br>two');
    });

    it('shows a dividing line and a quote', () => {
      renderText('a\n\n---\n\n> **b**\n>\n> c');

      const quote = screen.getByRole('blockquote');

      expect(screen.getByRole('separator')).toBeInTheDocument();
      expect(quote.querySelectorAll('p')).toHaveLength(PAIR);
      expect(within(quote).getByText('b').tagName).toBe('STRONG');
    });
  });

  describe('lists', () => {
    it('shows a bullet list, and a numbered list with its own first number', () => {
      renderText('- a\n- b\n\ntext\n\n3. c\n4. d');

      const [bulletList, numberedList] = screen.getAllByRole('list');

      expect(bulletList?.tagName).toBe('UL');
      expect(bulletList?.children).toHaveLength(PAIR);
      expect(numberedList?.tagName).toBe('OL');
      expect(numberedList).toHaveAttribute('start', '3');
      expect(numberedList?.children).toHaveLength(PAIR);
    });

    it('shows a list in the item it belongs to', () => {
      renderText('- a\n  1. b\n- c');

      const inner = screen.getByText('b').closest('ol');

      expect(inner?.parentElement?.tagName).toBe('LI');
      expect(inner?.parentElement).toHaveTextContent('ab');
    });

    it('shows two paragraphs and a code block in an item', () => {
      renderText('- a\n\n  b\n\n  ```\n  c\n  ```');

      const item = screen.getByRole('listitem');

      expect(item.querySelectorAll('p')).toHaveLength(PAIR);
      expect(item.querySelector('pre')).toHaveTextContent('c');
    });

    it.each(['- **a** `b`\n- c', '- **a** `b`\n\n- c'])(
      'shows the marks of an item in %j',
      (text) => {
        const container = renderText(text);

        expect(screen.getAllByRole('listitem')).toHaveLength(PAIR);
        expect(container.querySelector('li strong')).toHaveTextContent('a');
        expect(container.querySelector('li code')).toHaveTextContent('b');
      },
    );
  });

  describe('code blocks', () => {
    it.each(['```ts\n**a**\n  <b>x</b>\n```', '    **a**\n      <b>x</b>'])(
      'keeps the content of %j as it is written',
      (text) => {
        const container = renderText(text);

        expect(container.querySelector('pre > code')?.textContent).toBe('**a**\n  <b>x</b>');
        expect(container.querySelector('strong, b')).toBeNull();
      },
    );
  });

  describe('tables', () => {
    it('shows the head, the cells with their marks, and the alignment', () => {
      renderText('| a | b | c |\n|:-:|--:|---|\n| **d** | `e` | f |');

      expect(screen.getAllByRole('columnheader').map(({ textContent }) => textContent)).toEqual([
        'a',
        'b',
        'c',
      ]);
      expect(screen.getAllByRole('row')).toHaveLength(PAIR);
      expect(screen.getByText('d').tagName).toBe('STRONG');
      expect(screen.getByRole('columnheader', { name: 'a' })).toHaveClass(
        String(classes['center']),
      );
      expect(screen.getByRole('cell', { name: 'e' })).toHaveClass(String(classes['right']));
      expect(screen.getByRole('cell', { name: 'f' })).not.toHaveAttribute('class');
    });

    it('has no empty head cell', () => {
      const container = renderText('| | b |\n|---|---|\n| c | d |');

      expect(screen.getByRole('columnheader')).toHaveTextContent('b');
      expect(container.querySelector('thead td')).toBeEmptyDOMElement();
    });
  });

  describe('what is text as it is written', () => {
    it.each([
      { place: 'a paragraph', text: `see ${DANGEROUS_LINE}`, selector: 'p' },
      { place: 'a list', text: `- see ${DANGEROUS_LINE}`, selector: 'li' },
      { place: 'a table', text: `| a |\n|---|\n| see ${DANGEROUS_LINE} |`, selector: 'tbody td' },
    ])('has no link, script or image in $place', ({ text, selector }) => {
      const container = renderText(text);

      expect(container.querySelector(selector)?.textContent).toBe(`see ${DANGEROUS_LINE}`);
      expect(container.querySelector('a, script, img')).toBeNull();
    });

    it.each([
      '<div onclick="x()">\n  <b>a</b>\n</div>',
      '<script>alert(1)</script>',
      '<img src="x" onerror="alert(1)">',
      '<!-- a -->',
      '[1]: https://a.example',
    ])('shows the block %j', (text) => {
      const container = renderText(text);

      expect(container.textContent).toBe(text);
      expect(container.querySelector('b, a, script, img')).toBeNull();
    });

    it('shows an image as a link', () => {
      const container = renderText('![a shot](https://a.example/a.png)');

      expect(screen.getByRole('link', { name: 'a shot' })).toHaveAttribute(
        'href',
        'https://a.example/a.png',
      );
      expect(container.querySelector('img')).toBeNull();
    });
  });

  describe('headings', () => {
    it.each([
      { startLevel: 3, headingList: ['H3 A', 'H4 B', 'H3 C'] },
      { startLevel: 2, headingList: ['H2 A', 'H3 B', 'H2 C'] },
    ] as const)('starts at level $startLevel and skips none', ({ startLevel, headingList }) => {
      renderText('### A\n\n##### B\n\n### C', startLevel);

      expect(getHeadingList()).toEqual(headingList);
    });

    it('counts a heading in a quote and in a list in the order of the text', () => {
      renderText('# A\n\n> ### B\n\n- a\n\n  ##### C\n\n## D');

      expect(getHeadingList()).toEqual(['H3 A', 'H4 B', 'H5 C', 'H4 D']);
    });

    it('leaves out a heading without a text', () => {
      renderText('#\n\n## A');

      expect(getHeadingList()).toEqual(['H3 A']);
    });

    it('keeps a heading that is only an address without a text', () => {
      renderText('# ![](https://a.example/a.png)');

      expect(getHeadingList()).toEqual(['H3 https://a.example/a.png']);
    });
  });

  describe('boxes', () => {
    it.each(['- [x] **Tests**\n- [ ] Docs', '- [x] **Tests**\n\n- [ ] Docs'])(
      'shows ticked and not ticked in %j',
      async (text) => {
        const container = renderText(text);
        const ticked = screen.getByRole('checkbox', { name: 'Tests' });
        const open = screen.getByRole('checkbox', { name: 'Docs' });

        expect(ticked).toBeChecked();
        expect(ticked).toBeDisabled();
        expect(open).toBeDisabled();

        await userEvent.click(open);

        expect(open).not.toBeChecked();
        expect(container.textContent).toBe('TestsDocs');
      },
    );

    it.each(['- [ ] Docs\n  - Guide', '- [ ] Docs\n\n  - Guide'])(
      'has only its own line as the name in %j',
      (text) => {
        renderText(text);

        expect(screen.getByRole('checkbox')).toHaveAccessibleName('Docs');
        expect(screen.getByText('Guide')).toBeInTheDocument();
      },
    );

    it('has a name when its line is HTML', () => {
      renderText('- [x] <div>a</div>');

      expect(screen.getByRole('checkbox')).toHaveAccessibleName('<div>a</div>');
    });
  });

  it('lets Tab reach a code block and a table', async () => {
    const container = renderText('```\na\n```\n\n| b |\n|---|\n| c |');

    await userEvent.tab();
    expect(container.querySelector('pre')).toHaveFocus();

    await userEvent.tab();
    expect(screen.getByRole('table').parentElement).toHaveFocus();
  });

  it.each(['', '  \n \n\t\n', '#'])('shows nothing for %j', (text) => {
    expect(renderText(text)).toBeEmptyDOMElement();
  });
});
