# Design

`MarkdownText` has two props: `text`, and `startHeadingLevel` (1 to 6). The language and the element around it belong to the caller, as with `MarkdownLine`. It walks the block tokens of `Lexer.lex` and gives the inline tokens to `MarkdownTokens` of `markdown-line`, so the rules of a line have one source. No HTML string is made.

## Heading levels

Walk the headings in the order of the text, also those in quotes and lists, and keep a stack of the open ones. Before a heading, drop every open one that is as deep or deeper. The level is the start level plus the number that is left, at most 6.

| Depths in the text | Start | Levels |
|---|---|---|
| 3, 5, 3 | 3 | 3, 4, 3 |
| 3, 5, 3 | 2 | 2, 3, 2 |
| 1, 3, 2 | 3 | 3, 4, 4 |
| 3, 1, 2 | 3 | 3, 3, 4 |
| 1, 2, 3, 4 | 4 | 4, 5, 6, 6 |

Not chosen: one fixed level per depth. It would give 3, 5, 4 for the third row, which skips a level. The price is that two depths can share a level, as in the third and fourth row.

A heading without a text (`#` alone) is left out and does not count: an empty heading is a barrier.

## Line breaks

The lexer runs with `{ gfm: true, breaks: true }`. Both are needed: options replace the defaults of `Lexer.lex`, and without `gfm` there are no line breaks, tables or bare addresses. So a new line inside a paragraph is a line break. The texts are comments, and GitHub shows them so. `marked` then gives a `br` token, also for two spaces or a backslash at the end of a line. `MarkdownLine` gets one line and is not affected.

## What is text as written

An HTML token and every token without a rule show their `raw`. The one exception is `space`, the empty lines between two blocks: it renders nothing. A text of spaces and line breaks is a single `space` token, so it shows nothing for the same reason. A block of HTML keeps its own lines. An address definition (`[1]: https://a.example`) falls under this too: hiding it would hide the address of a refused link.

## Lists and boxes

- In a list without blank lines an item holds `text` tokens with their own `tokens`; with blank lines it holds paragraphs. The `checkbox` token stands directly in the item in the first case and inside the first paragraph in the second. Take it out before the inline tokens go to `MarkdownTokens`, which would print it as `[x] `. For the same reason do not build the line from the `raw` or `text` of that paragraph: both still start with `[x] `.
- A box is a native `input type="checkbox"`, checked or not, and disabled. Its name is the text of its own line (`aria-labelledby`), because a component of `@docket/ui` holds no words. The nested list is not a part of the name.

## Width and keyboard

- `pre` scrolls itself, and a table stands in an element that scrolls. Both always have `tabIndex={0}`, without a measurement of whether they overflow. They have no name of their own: the component has no words, and the content is read anyway.
- `overflow-wrap: anywhere` is inherited, and in a cell it would press a column down to one letter instead of letting the table scroll. A cell therefore needs `overflow-wrap: normal` or `break-word`.
- An empty cell in the head of a table is a `td`, because an empty `th` is an axe finding.

## Test of the arrow keys

The key events of `userEvent` from `storybook/test` are synthetic: Tab moves the focus, but an arrow key does not scroll. `userEvent` from `vitest/browser` sends a real key, and the element scrolls. That module works only under Vitest, so the `play` function loads it with a dynamic `import()` inside `if ('__vitest_browser__' in globalThis)`. In the Storybook UI the step is left out, and `storybook build` still works.

Do not use `import.meta.env.VITEST` as the condition: it is `undefined` in the storybook project, and the step would be skipped in silence with a green test.

## Look

The mockup (`docs/design/mockups/stopped.html`) shows paragraphs, lists, bold and code only. The rest uses the existing tokens: the start level has the look of a card title, deeper headings the text size in bold; a code block has the font of code on `surface-container`; a quote, a table and a dividing line use `outline-variant`.
