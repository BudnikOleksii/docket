# Tasks

Story: #52

The rules that are not obvious (heading levels, line breaks, boxes, what scrolls) are in `design.md`. No new dependency, no page, no message.

The component (`packages/shared/ui/src/markdown-text/`, tests in `MarkdownText.test.tsx` unless named)

- [ ] Test first: paragraphs, a soft and a hard line break, a dividing line and a quote; the marks and links inside a paragraph. Then `MarkdownText` with the lexer of `marked`, its block renderer, and `br` in `../markdown-line/MarkdownTokens.tsx`. The tests of `MarkdownLine` stay green unchanged.
- [ ] Test first: bullet and numbered lists, a list that starts at 3, a list in a list, an item with two paragraphs, a code block in an item. Marks work in an item with and without blank lines between the items.
- [ ] Test first: a fenced and an indented code block, with Markdown marks and HTML in it that stay text.
- [ ] Test first: a table with aligned columns, marks in a cell, and an empty cell in its head, which is a `td`.
- [ ] Test first, one text with a `javascript:` link, a `<script>` tag and an `<img onerror>`, given in a paragraph, in a list and in a table: all three are text as written, and there is no link, script or image. Also an HTML block over several lines, an image with an `https` address, and an address definition.
- [ ] Test first (`get-heading-levels.test.ts`): the levels of a list of depths, with every row of the table in `design.md`. Then the pure function.
- [ ] Test first: a text whose headings are `###`, `#####`, `###` with the start levels 3 and 2; a heading in a quote and in a list counts in the order of the text; a heading without a text is left out.
- [ ] Test first: boxes in a list with and without blank lines: ticked or not, disabled, named by their own line without the nested list; a click changes nothing.
- [ ] Test first: a code block and a table can be reached with Tab.
- [ ] Test first: an empty text and one of spaces and line breaks render nothing at all, no empty element.
- [ ] Styles in `MarkdownText.module.scss`, with the tokens only. The look of bold, code and links in a line is written once for both components; a code block does not take the size and line height of code in a line.

Stories (`apps/storybook/src/stories/MarkdownText.stories.tsx`)

- [ ] `RecordedReportLight` and `RecordedReportDark`: the last report of #230, copied from `apps/api/fixtures/github/supertool/items/230/comments.json` (comment 8033233308) without its marker line, as the API returns it. The text is a constant in a `.ts` file next to the story, a list of single-quoted lines joined with a line break: the formatter leaves the content of a string alone, and it would rewrite an `.md` file. The storybook does not import from `apps/api`. The `play` function finds the numbered list of two, the list of three options and `A2` as code.
- [ ] `EveryElementLight` and `EveryElementDark`: every element of behaviour 1, boxes and a nested list included.
- [ ] `LongTexts` at the viewport `phone`: a long word, a long address, a long line of code and a wide table, also in a list and in a quote. The `play` function measures: the component is not wider than its container, the page does not scroll sideways, the code block and the table have `scrollWidth` above `clientWidth`.
- [ ] `KeyboardScroll` at the viewport `phone`, with a wide code block and a wide table. The `play` function moves with Tab to each of the two and expects the focus there. Then it presses the right arrow key and waits until the `scrollLeft` of the element is above 0, while the `scrollLeft` of the page stays 0. The key comes from `userEvent` of `vitest/browser`, not of `storybook/test`: why, and the condition around this step, is in `design.md`, "Test of the arrow keys". See the story fail once with a wrong expected value after the key press, so that it is certain that the step runs.

Documents and proof

- [ ] Add `MarkdownText` to "Components" in `packages/shared/ui/AGENTS.md`: the start level, the lines of a comment, who owns the language. Name it in the `Knowledge delta:` line of the PR body.
- [ ] Visual QA (`docs/ai/knowledge/visual-qa.md`) of the stories in both themes at 1440 and 412 px, with the keyboard focus on a code block and on a table. Press the right arrow key there: the content scrolls and the page does not. The component has no words of its own, so there is one language.
- [ ] Archive (`docs/sdd/spec.md` §9.3): apply the delta to `docs/specs/design-system/spec.md`, then move this folder to `docs/changes/archive/<YYYY-MM-DD>-report-read-as-markdown/`.
- [ ] Gates: `pnpm turbo run test --filter=@docket/ui --force` and `pnpm turbo run test --filter=@docket/storybook --force`; then `pnpm gates` green on the last commit; hand its last line over for the PR body.
