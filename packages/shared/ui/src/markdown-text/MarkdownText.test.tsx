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

const ONE = 1;
const MARKDOWN_ELEMENTS =
  'strong, em, code, a, br, h1, h2, h3, h4, h5, h6, ul, ol, blockquote, pre, table, hr, input';

const PLACE_LIST = [
  { place: 'by itself', firstPrefix: '', prefix: '' },
  { place: 'in an item', firstPrefix: '- ', prefix: '  ' },
  { place: 'in a quote', firstPrefix: '> ', prefix: '> ' },
];

const prepareBlock = (block: string, prefix: string, firstPrefix: string): string =>
  `${firstPrefix}${block.replaceAll('\n', `\n${prefix}`)}`;

const getMarkList = () =>
  screen.queryAllByText(/^U\+[\dA-F]{4,6}$/u).map(({ textContent }) => textContent);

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

  it('shows the title of a link in every place, and a definition as it is written', () => {
    const link = '[a](https://a.example/x "t")';
    const definition = '[r]: https://b.example "u"';
    const container = renderText(
      `${link}\n\n- ${link}\n\n# ${link}\n\n| h |\n|---|\n| ${link} |\n\n[b][r]\n\n${definition}`,
    );

    expect(
      [...container.querySelectorAll('p, li, h3, tbody td')].map(({ textContent }) => textContent),
    ).toEqual(['a (t)', 'a (t)', 'a (t)', 'a (t)', 'b (u)', definition]);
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

    describe.each(PLACE_LIST)('$place', ({ prefix, firstPrefix }) => {
      it.each([
        { block: '```ts title="a" **b** &amp;\n**c**\n```', words: 'ts title="a" **b** &amp;' },
        { block: '```ts\n**c**\n```', words: 'ts' },
        { block: '~~~ts\n**c**', words: 'ts' },
        { block: '```a  b\n**c**\n```', words: 'a  b' },
      ])('shows the words of $block above it', ({ block, words }) => {
        const container = renderText(prepareBlock(block, prefix, firstPrefix));
        const codeBlock = container.querySelector('pre');

        expect(codeBlock?.previousElementSibling?.tagName).toBe('P');
        expect(codeBlock?.previousElementSibling?.textContent).toBe(words);
        expect(codeBlock?.textContent).toBe('**c**');
        expect(container.querySelector('strong')).toBeNull();
      });

      it.each(['```\na\n```', '```  \na\n```', '    a'])('shows no line above %j', (block) => {
        const container = renderText(prepareBlock(`b\n\n${block}`, prefix, firstPrefix));

        expect(container.querySelector('pre')?.previousElementSibling).toHaveTextContent('b');
        expect(container.querySelector('pre')).toHaveTextContent('a');
        expect(container.querySelectorAll('p')).toHaveLength(ONE);
      });
    });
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

    it('fills a row that has fewer cells than the head', () => {
      renderText('| a | b |\n|---|---|\n| c |');

      expect(screen.getAllByRole('cell').map(({ textContent }) => textContent)).toEqual(['c', '']);
    });

    it.each(PLACE_LIST)(
      'is as it is written $place when a row has more cells than the head',
      ({ prefix, firstPrefix }) => {
        const table = '| a | b |\n|---|---|\n| **c** | d |\n| e | f | g |';
        const otherTable = '| h |\n|---|\n| i |';
        const container = renderText(
          prepareBlock(`${table}\n\n${otherTable}`, prefix, firstPrefix),
        );
        const asWritten = container.querySelector(`.${String(classes['raw'])}`);

        expect(asWritten?.textContent).toBe(table);
        expect(container.querySelector('strong')).toBeNull();
        expect(screen.getByRole('table')).toHaveTextContent('hi');
      },
    );

    it.each([
      { row: String.raw`| c \| d |`, cell: 'c | d', code: undefined },
      { row: '| `c\\|d` |', cell: 'c|d', code: 'c|d' },
      { row: 'c', cell: 'c', code: undefined },
    ])('keeps the row $row under a head of one cell', ({ row, cell, code }) => {
      const container = renderText(`| a |\n|---|\n${row}`);

      expect(screen.getByRole('cell').textContent).toBe(cell);
      expect(container.querySelector('td code')?.textContent).toBe(code);
    });

    it.each([
      String.raw`| c \| d | e |`,
      '| `c\\|d` | e |',
      '| `c|d` |',
      String.raw`| c \\| d |`,
      '| c | |',
      'c | d',
    ])('is as it is written with the row %s under a head of one cell', (row) => {
      const text = `| a |\n|---|\n${row}`;
      const container = renderText(text);

      expect(container.textContent).toBe(text);
      expect(container.querySelector('table, code')).toBeNull();
    });

    it('ends a cell at a line in code', () => {
      renderText('| a | b |\n|---|---|\n| `c|d` |');

      expect(screen.getAllByRole('cell').map(({ textContent }) => textContent)).toEqual([
        '`c',
        'd`',
      ]);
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

describe('MarkdownText with a hidden character', () => {
  describe('in the text', () => {
    it.each([
      { place: 'a paragraph', block: 'a\u202Eb' },
      { place: 'a heading', block: '## a\u202Eb' },
      { place: 'an underlined heading', block: 'a\u202Eb\n---' },
      { place: 'an item', block: '- a\u202Eb\n- c' },
      { place: 'an item with a box', block: '- [x] a\u202Eb' },
      { place: 'a quote', block: '> a\u202Eb' },
      { place: 'a code block', block: '```\n  a\u202Eb\n```' },
      { place: 'the language of a code block', block: '```t\u202Es\na\n```' },
      { place: 'a head cell', block: '| a\u202E | b |\n|---|---|\n| c | d |' },
      { place: 'a body cell', block: '| a | b |\n|---|---|\n| c | d\u202E |' },
      { place: 'a cell without a head', block: '| a |\n|---|\n| c | d\u202E |' },
      { place: 'HTML', block: '<div>\n  a\u202Eb\n</div>' },
    ])('is shown as it is written when it stands in $place', ({ block }) => {
      const text = `**x**\n\n${block}\n`;
      const container = renderText(text);

      expect(container.textContent).toBe(text.replace('\u202E', 'U+202E'));
      expect(getMarkList()).toEqual(['U+202E']);
      expect(container.querySelector(MARKDOWN_ELEMENTS)).toBeNull();
      expect(container.querySelectorAll('p')).toHaveLength(ONE);
      expect(container.innerHTML).not.toContain('\u202E');
    });

    it.each([
      { text: 'a\rb **c**', shown: 'aU+000Db **c**' },
      { text: '\uFEFF', shown: 'U+FEFF' },
      { text: '*\uFE0F\u20E3 a* x\u200By', shown: '*\uFE0F\u20E3 a* xU+200By' },
      { text: '**a**\r\n\r\nb\u200B', shown: '**a**\n\nbU+200B' },
    ])('reads $shown', ({ text, shown }) => {
      const container = renderText(text);

      expect(container.textContent).toBe(shown);
      expect(getMarkList()).toHaveLength(ONE);
      expect(container.querySelector(MARKDOWN_ELEMENTS)).toBeNull();
    });
  });

  describe('a character reference', () => {
    it.each([
      { text: 'a&#x200b;b', selector: 'p' },
      { text: '**a&#x200b;b**', selector: 'p > strong' },
      { text: '# a&#x200b;b', selector: 'h3' },
      { text: '| a&#x200b;b |\n|---|\n| c |', selector: 'th' },
      { text: '| c |\n|---|\n| a&#x200b;b |', selector: 'tbody td' },
      { text: '[a&#x200b;b](https://a.example/x)', selector: 'a[href="https://a.example/x"]' },
    ])('is a mark in $selector', ({ text, selector }) => {
      const container = renderText(text);

      expect(container.querySelector(selector)?.textContent).toBe('aU+200Bb');
      expect(getMarkList()).toEqual(['U+200B']);
      expect(container.innerHTML).not.toContain('\u200B');
    });

    it('stays as it is written in code and in a code block', () => {
      const container = renderText('`&#x200b;`\n\n```\n&#x200b;\n```');

      expect([...container.querySelectorAll('code')].map(({ textContent }) => textContent)).toEqual(
        ['&#x200b;', '&#x200b;'],
      );
      expect(getMarkList()).toEqual([]);
    });
  });

  it('marks the rest of an emoji that Markdown splits', () => {
    const container = renderText('*\uFE0F\u20E3 a*');

    expect(container.querySelector('em')?.textContent).toBe('U+FE0F\u20E3 a');
    expect(getMarkList()).toEqual(['U+FE0F']);
  });

  it('stays Markdown without a mark when it has only whole emoji', () => {
    const container = renderText(
      '# \u26A0\uFE0F\n\n- \u{1F469}\u200D\u{1F4BB} [a](https://a.example/x "\u26A0\uFE0F")',
    );

    expect(getHeadingList()).toEqual(['H3 \u26A0\uFE0F']);
    expect(container.querySelector('li')?.textContent).toBe(
      '\u{1F469}\u200D\u{1F4BB} a (\u26A0\uFE0F)',
    );
    expect(screen.getByRole('link')).toHaveAttribute('href', 'https://a.example/x');
    expect(getMarkList()).toEqual([]);
  });

  it('is the same with both kinds of line break', () => {
    const text = 'one\ntwo\n\nthree\n\n- a\n- b\n\n```\nc\nd\n```\n\n| e |\n|---|\n| f |\n';
    const expected = renderText(text).innerHTML;
    const actual = renderText(text.replaceAll('\n', '\r\n')).innerHTML;

    expect(actual).toBe(expected);
    expect(getMarkList()).toEqual([]);
  });
});
