import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { MarkdownLine } from './MarkdownLine';

const ONE_MARK = 1;
const MARKDOWN_ELEMENTS = 'strong, em, code, a, br, img, b';

const getMarkList = () =>
  screen.queryAllByText(/^U\+[\dA-F]{4,6}$/u).map(({ textContent }) => textContent);

const renderLine = (text: string): HTMLElement => {
  const { container } = render(<MarkdownLine text={text} />);

  return container;
};

const getLinkList = () =>
  screen
    .queryAllByRole('link')
    .map((link) => ({ text: link.textContent, href: link.getAttribute('href') }));

describe('MarkdownLine', () => {
  it('shows bold, italic and code, and leaves out the backslash before a mark', () => {
    const container = renderLine('**Form:** press *Save* or `Ctrl+S` \\*now\\*, ~~later~~');

    expect(screen.getByText('Form:').tagName).toBe('STRONG');
    expect(screen.getByText('Save').tagName).toBe('EM');
    expect(screen.getByText('Ctrl+S').tagName).toBe('CODE');
    expect(container.textContent).toBe('Form: press Save or Ctrl+S *now*, ~~later~~');
  });

  it('shows marks inside each other and inside the text of a link', () => {
    const container = renderLine('**a *b* `c`** [**d** `e`](https://a.example/x)');

    expect(container.querySelector('strong > em')).toHaveTextContent('b');
    expect(container.querySelector('strong > code')).toHaveTextContent('c');
    expect(container.querySelector('a > strong')).toHaveTextContent('d');
    expect(container.querySelector('a > code')).toHaveTextContent('e');
  });

  it('shows HTML and character references as they are written', () => {
    const line = '<script>alert(1)</script> <a href="https://a.example">x</a> &amp;';
    const container = renderLine(line);

    expect(container.textContent).toBe(line);
    expect(container.querySelector('script, a')).toBeNull();
  });

  it.each([
    { line: '[a](https://a.example/x)', text: 'a', href: 'https://a.example/x' },
    { line: '[b](http://b.example)', text: 'b', href: 'http://b.example/' },
    { line: 'https://g.example', text: 'https://g.example', href: 'https://g.example/' },
    { line: '[h](http:x.example)', text: 'h', href: 'http://x.example/' },
    { line: '![a shot](https://a.example/a.png)', text: 'a shot', href: 'https://a.example/a.png' },
    {
      line: '![](https://a.example/b.png)',
      text: 'https://a.example/b.png',
      href: 'https://a.example/b.png',
    },
    {
      line: '![a [b](https://b.example)](https://a.example/a.png)',
      text: 'a [b](https://b.example)',
      href: 'https://a.example/a.png',
    },
    {
      line: '[![d](https://a.example/d.png)](https://d.example)',
      text: 'd',
      href: 'https://d.example/',
    },
    { line: '[](https://a.example/x)', text: 'https://a.example/x', href: 'https://a.example/x' },
    {
      line: '[![](https://a.example/b.png)](https://d.example/y)',
      text: 'https://d.example/y',
      href: 'https://d.example/y',
    },
  ])('shows $line as one link and loads no image', ({ line, text, href }) => {
    const container = renderLine(line);

    expect(getLinkList()).toEqual([{ text, href }]);
    expect(container.textContent).toBe(text);
    expect(container.querySelector('img')).toBeNull();
  });

  it.each([
    '[c](javascript:alert(1))',
    '[c](JavaScript:alert(1))',
    '[d](data:text/html,x)',
    '[e](//e.example)',
    '[f](docs/f.md)',
    'h@h.example',
    '![c](data:image/png,x)',
    '[**b** \\* `c`](javascript:x)',
  ])('shows %s as text, exactly as it is written', (line) => {
    const container = renderLine(line);

    expect(container.textContent).toBe(line);
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(container.querySelector('img')).toBeNull();
  });

  it.each([
    { line: '[**a** b](https://a.example/x)', text: 'a b' },
    { line: 'https://g.example', text: 'https://g.example' },
    { line: '![a shot](https://a.example/a.png)', text: 'a shot' },
    { line: '[](https://a.example/x)', text: 'https://a.example/x' },
    { line: '[c](javascript:alert(1))', text: '[c](javascript:alert(1))' },
    { line: '***[d](https://a.example/x)***', text: 'd' },
  ])('shows $line without a link when it is asked to', ({ line, text }) => {
    const { container } = render(<MarkdownLine isWithoutLinks text={line} />);

    expect(container.textContent).toBe(text);
    expect(container.querySelector('a, img')).toBeNull();
  });

  it('keeps the marks in the words of a link that it leaves out', () => {
    render(<MarkdownLine isWithoutLinks text="[**a** b](https://a.example/x)" />);

    expect(screen.getByText('a').tagName).toBe('STRONG');
  });
});

describe('MarkdownLine with a title', () => {
  const ADDRESS = 'https://a.example/x';
  const IMAGE_ADDRESS = 'https://a.example/a.png';
  const OUTER_ADDRESS = 'https://d.example/y';

  const TITLE_CASE_LIST = [
    { line: `[a](${ADDRESS} "t") b`, text: 'a (t) b', link: { text: 'a', href: ADDRESS } },
    {
      line: `![a shot](${IMAGE_ADDRESS} 't')`,
      text: 'a shot (t)',
      link: { text: 'a shot', href: IMAGE_ADDRESS },
    },
    { line: `[](${ADDRESS} (t))`, text: `${ADDRESS} (t)`, link: { text: ADDRESS, href: ADDRESS } },
    {
      line: `[![d](${IMAGE_ADDRESS} "in")](${OUTER_ADDRESS} "out")`,
      text: 'd (in) (out)',
      link: { text: 'd (in)', href: OUTER_ADDRESS },
    },
    {
      line: `[![](${IMAGE_ADDRESS} "in")](${OUTER_ADDRESS} "out")`,
      text: `${OUTER_ADDRESS} (in) (out)`,
      link: { text: `${OUTER_ADDRESS} (in)`, href: OUTER_ADDRESS },
    },
    {
      line: `[**![d](${IMAGE_ADDRESS} "in")**](${OUTER_ADDRESS} "out")`,
      text: 'd (in) (out)',
      link: { text: 'd (in)', href: OUTER_ADDRESS },
    },
    {
      line: `[**![](${IMAGE_ADDRESS} "one")** ![](${IMAGE_ADDRESS} "two")](${OUTER_ADDRESS})`,
      text: `${OUTER_ADDRESS} (one) (two)`,
      link: { text: `${OUTER_ADDRESS} (one) (two)`, href: OUTER_ADDRESS },
    },
  ];

  it.each(TITLE_CASE_LIST)('shows the titles of $line', ({ line, text, link }) => {
    const container = renderLine(line);

    expect(container.textContent).toBe(text);
    expect(getLinkList()).toEqual([link]);
    expect(container.querySelector('img')).toBeNull();
  });

  it.each(TITLE_CASE_LIST)('shows the titles of $line without a link', ({ line, text }) => {
    const { container } = render(<MarkdownLine isWithoutLinks text={line} />);

    expect(container.textContent).toBe(text);
    expect(container.querySelector('a, img')).toBeNull();
  });

  it('keeps the title of an image in bold inside its element', () => {
    const container = renderLine(`[**![d](${IMAGE_ADDRESS} "in")**](${OUTER_ADDRESS})`);

    expect(container.querySelector('a > strong')?.textContent).toBe('d (in)');
  });

  it('shows the marks in a title as they are written', () => {
    const container = renderLine(`[a](${ADDRESS} "**b** \\"c\\" <i>d</i> &amp; &#x200b;")`);

    expect(container.textContent).toBe('a (**b** "c" <i>d</i> &amp; &#x200b;)');
    expect(container.querySelector('strong, em, i')).toBeNull();
    expect(getMarkList()).toEqual([]);
  });

  it.each([
    { line: `[a](${ADDRESS} "")`, text: 'a' },
    { line: `[a](${ADDRESS} "  ")`, text: 'a' },
    { line: '[c](docs/f.md "t")', text: '[c](docs/f.md "t")' },
  ])('adds nothing to $line', ({ line, text }) => {
    expect(renderLine(line).textContent).toBe(text);
  });
});

describe('MarkdownLine with a hidden character', () => {
  describe('in the line', () => {
    it.each([
      '**c** a\u200Bb',
      '**c\u200B**',
      '**c** *a\u200Bb*',
      '**c** `a\u200Bb`',
      '**c** [a\u200Bb](https://a.example/x)',
      '**c** [b](https://a.example/x\u200By)',
      '**c** [a](https://a.example "t\u200B")',
      '**c** https://a.example/x\u200By',
      '**c** [a](javascript:x\u200B)',
      '**c** ![a\u200Bb](https://a.example/a.png)',
      '**c** <b title="\u200B">x</b>',
      '**c**  a\nb\u200B',
    ])('is %j as it is written, with a mark', (line) => {
      [false, true].forEach((isWithoutLinks) => {
        const { container, unmount } = render(
          <MarkdownLine isWithoutLinks={isWithoutLinks} text={line} />,
        );

        expect(container.textContent).toBe(line.replace('\u200B', 'U+200B'));
        expect(container.querySelector(MARKDOWN_ELEMENTS)).toBeNull();
        expect(getMarkList()).toEqual(['U+200B']);
        unmount();
      });
    });

    it.each([
      { line: 'a\rb **c**', text: 'aU+000Db **c**' },
      { line: '\uFEFF', text: 'U+FEFF' },
      { line: '*\uFE0F\u20E3 a* x\u200By', text: '*\uFE0F\u20E3 a* xU+200By' },
      { line: '**a**\r\nb\u200B', text: '**a**\nbU+200B' },
    ])('reads $text', ({ line, text }) => {
      const container = renderLine(line);

      expect(container.textContent).toBe(text);
      expect(getMarkList()).toHaveLength(ONE_MARK);
      expect(container.querySelector(MARKDOWN_ELEMENTS)).toBeNull();
    });
  });

  it.each(['a&#x200b;b', '**a&#x200b;b**', '[a&#x200b;b](https://a.example/x)'])(
    'marks the character reference in %j and keeps the element',
    (line) => {
      const container = renderLine(line);
      const markedHtml = container.innerHTML.replace(
        /<span class="[^"]*mark[^"]*">U\+200B<\/span>/u,
        '',
      );

      expect(container.textContent).toBe('aU+200Bb');
      expect(getMarkList()).toEqual(['U+200B']);
      expect(markedHtml).toBe(renderLine(line.replace('&#x200b;', '')).innerHTML);
    },
  );

  it('shows a character reference in code as it is written', () => {
    const container = renderLine('`a&#x200b;b`');

    expect(container.querySelector('code')?.textContent).toBe('a&#x200b;b');
    expect(getMarkList()).toEqual([]);
  });

  it('marks the character reference in the words of a link that it leaves out', () => {
    // Not as a string in the attribute, because JSX would decode the reference itself.
    const line = '[a&#x202e;b](https://a.example/x)';
    const { container } = render(<MarkdownLine isWithoutLinks text={line} />);

    expect(container.textContent).toBe('aU+202Eb');
    expect(getMarkList()).toEqual(['U+202E']);
    expect(container.querySelector('a')).toBeNull();
  });

  it('marks the rest of an emoji that Markdown splits', () => {
    const container = renderLine('*\uFE0F\u20E3 a*');

    expect(container.querySelector('em')?.textContent).toBe('U+FE0F\u20E3 a');
    expect(getMarkList()).toEqual(['U+FE0F']);
  });

  it('stays Markdown without a mark when it has only whole emoji', () => {
    const container = renderLine(
      '**\u26A0\uFE0F** \u{1F469}\u200D\u{1F4BB} [a](https://a.example/x "\u26A0\uFE0F")',
    );

    expect(container.textContent).toBe('\u26A0\uFE0F \u{1F469}\u200D\u{1F4BB} a (\u26A0\uFE0F)');
    expect(screen.getByText('\u26A0\uFE0F').tagName).toBe('STRONG');
    expect(getLinkList()).toEqual([{ text: 'a', href: 'https://a.example/x' }]);
    expect(getMarkList()).toEqual([]);
  });
});
