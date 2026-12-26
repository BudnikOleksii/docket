# Tasks

Story: #68

The decisions that are not obvious are in `design.md`. Hidden characters in tests, stories and mocks are written as escapes (`\u202E`), never as themselves. A test that a character is gone reads the `textContent` of the whole container, not only the mark.

Rule and mark (`packages/shared/ui/src/hidden-characters/`)

- [ ] Move `hidden-characters.ts`, its test, `MarkedText.tsx` and its style sheet out of `diff-file/`, and correct every import, also the one of `getHiddenCharacterCount` in `packages/surfaces`. No test changes but for its imports.
- [ ] Test first (`hidden-characters.test.ts`): the rule for a text: no mark for a tab, U+000A, U+000D with U+000A, and the four whole emoji; marks for a lone U+000D, for U+200D and U+FE0F outside an emoji, after U+1F469 before `x`, and for tag characters that are no flag. The rule for a diff still marks U+FE0F in "⚠️" and U+000D at the end of a line. Then the second reader of the one pattern.
- [ ] Test first: the characters to compare for the check of `design.md`: U+FE0F of "⚠️" and U+200D of "👩‍💻" are in the list, in the order of the text; a tab, U+000A and U+000D with U+000A are not, a lone U+000D is. Then the third reader, which also reads the one pattern.
- [ ] Test first: the plain text with codes. Then the function.
- [ ] Test first (`MarkedText.test.tsx`): the scenarios "Marks in a plain text" and "Line break and tab"; in `DiffFile.test.tsx` "An emoji in a diff". Then `MarkedText` with the rule for a text as its default, and `DiffFile` and `DiffTable` with the one for a diff.

Markdown (`packages/shared/ui/src/markdown-line/`, `markdown-text/`)

- [ ] Test first (`MarkdownLine.test.tsx`): marks in text, bold, italic, code, words of a link, description of an image, HTML and a refused address; the bare address with U+200B and its unchanged `href`; the line without links. Then `MarkdownTokens` and `MarkdownLink`.
- [ ] Test first (`MarkdownText.test.tsx`): the scenario "Every place in a text". Then `MarkdownBlocks`.
- [ ] Test first: the scenario "Only a hidden character", for the text, the head cell and the words of a link. Then `check-has-text.ts`, `check-is-shown.ts`, `MarkdownTable` and the `trimEnd()` in `MarkdownBlocks` ask the shared rule. The existing tests of an empty text, an empty heading and an empty head cell stay green unchanged.
- [ ] Test first, for the tokens of a line: the check of `design.md`, "Markdown that would lose a hidden character". Lost: a lone U+000D, and U+202E in the title of a link, in the address behind other words and in the address of a link without a text. Not lost: U+200B in a bare address, in the words of a link, in a refused address and in code; a split emoji (`*️⃣ a*`) with U+200B or U+FE0F in the text behind it. Lost, although U+FE0F is shown once: the first line of the scenario "An emoji that Markdown splits next to a lost character". Then the function, which compares the lists of the third reader.
- [ ] Test first (`MarkdownLine.test.tsx`): the scenarios "Line that would lose a hidden character", "An emoji that Markdown splits", "An emoji that Markdown splits next to a lost character", "An emoji in a place that is not shown" and "A lone U+000D", also with `isWithoutLinks`. The line with only "⚠️" in a title stays a link because of step 1 of `design.md` (no hidden character), so it is tested here and not on the function that compares. Then the text as written in `MarkdownLine`, with its style.
- [ ] Test first, for the blocks: lost are U+FEFF at the edge of both kinds of heading, U+FEFF in a cell that the head does not have, U+200B in the language of a code block. Then the function, which uses the one for a line.
- [ ] Test first (`MarkdownText.test.tsx`): the scenarios "Heading that would lose a hidden character", "Table that would lose a hidden character", "Address, title and language with a hidden character", the three about an emoji and "A lone U+000D". Then the text as written in `MarkdownText`.
- [ ] Test (`MarkdownText.test.tsx`): the scenario "Line breaks of a report", with a table: U+000D with U+000A gives the same HTML as U+000A and never the text as written.
- [ ] A table-driven test of both components: paragraph, both headings, item, quote, code, code block, head and body cell, HTML and bold, each with U+FEFF, U+000B, U+000C, U+000D, U+2028, U+2029 and U+200B at both edges and in the middle. The marks on the page are the hidden characters of the text, in its order. A U+000D before U+000A is a line break and not counted. Two more rows for each component have a split emoji (`*️⃣ a*`): next to a hidden character that is shown, where the U+FE0F of the emoji has a mark too, and next to one that is lost, where the text is as written and the whole emoji has no mark.

List of items (`packages/shared/ui/src/item-list/`)

- [ ] Test first (`ItemList.test.tsx`): U+200B in the id, the text, the note, a linked proof and one without an address; the `href` is unchanged. Then `ItemList`.

Queue (`packages/entities/src/item/ui/`)

- [ ] Test first (`WaitingCard.test.tsx`, `QueueRow.test.tsx`, `QuietPullRequest.test.tsx`): U+202E in each title, inside `lang="en"`; "⚠️ 👩‍💻" without a mark. Then the three components.
- [ ] Test first, in both languages: U+200B in the ids of the three reasons with ids, in a directory and in the name of a spec; the existing titles of the reasons stay as they are. Then `ReasonText`, `WaitingReasonText` and `<names>` and `<paths>` in both `item.json`.
- [ ] Test first: U+200B in bold in a first question, and in the words of a link in the sentence of a report. It may pass at once through `MarkdownLine`; keep it.

Pages (`packages/surfaces/src/item/`)

- [ ] Test first: U+202E in the title of an open pull request (`ItemScreen.test.tsx`), a merged one (`MergedContent.test.tsx`) and an open issue (`OpenIssueContent.test.tsx`), each with and without a reason, and in the title of the pull request of the issue. Then the three heads.
- [ ] Test first: U+200B in the reasons of the three pages, in a changed spec, and in the id, the text and the reason of a deviation. Then `ChangedSpecs` and `Deviations`.
- [ ] Test first: U+200B in a question and its heading (`MergedContent.test.tsx`), in a requirement with its proofs on the open and on the merged page (`StoryReview.test.tsx`, `MergedContent.test.tsx`).
- [ ] Test first (`AgentComment.test.tsx`): the scenario "Characters in a report", on both pages.
- [ ] Test first (`ItemScreen.test.tsx`): the main heading for an unknown name with U+202E, the label of the skeleton with U+200B, and the API asked with the raw values. Then `ItemContent`, `ItemNotKnown` and `ItemSkeleton`.
- [ ] Search `packages/entities/src`, `packages/surfaces/src` and `apps/web/src` once more for a text of the answer that does not go through `MarkedText`, `MarkdownLine`, `MarkdownText` or `ItemList`. A text that Docket writes itself, a repository name of the answer (the API checks its characters) and a number need nothing.

Stories (`apps/storybook/src/stories/`)

- [ ] `MarkdownLine.stories.tsx` and `MarkdownText.stories.tsx`: a story with marks in each place, light and dark. One more story of each shows a text as written, with a line break, a long word and marks. In `play`: each mark has a visible border; Hebrew words around a U+202E stand from left to right in their stored order (compare the rectangles, as in `DiffFile.stories.tsx`); with a long word that has marks nothing gets wider than the container. No axe violation.

Browser (`apps/e2e`)

- [ ] `item.spec.ts`: the title of the tab for `/owner/super%E2%80%AEtool/229`. Then the route in `apps/web` with the function from `surfaces`. Run this spec by itself.
- [ ] Run `queue-look.spec.ts` and `item-look.spec.ts`, each by itself: no picture changes. The only hidden character in the recorded files is in the body of #165, which no screen shows.
- [ ] Visual QA (`docs/ai/knowledge/visual-qa.md`) in both themes, both languages and at 1440 and 412 px, with mocked answers: the queue with marks in a card, a row, a question and an open quiet line; the page of a stopped story with marks in the title, a deviation and a report with a code block and a table; and the same page with a report that is shown as written, with a table and a long word. In each: axe has no violation and nothing scrolls sideways, also with a title of many marks in a row. Hand the result over for the PR body.

Documents and proof

- [ ] Update `packages/shared/ui/AGENTS.md` (where the rule and `MarkedText` are, the three readers, when a line or a text of Markdown is shown as it is written, and that the lexer of `marked` stays unchanged), `packages/entities/AGENTS.md` (a text from GitHub goes through `MarkedText`) and `packages/surfaces/AGENTS.md` if it says something that is no longer true. Name them in the `Knowledge delta:` line of the PR body.
- [ ] Archive (`docs/sdd/spec.md` §9.3): apply the deltas to `design-system`, `item` and `queue`, then move this folder to `docs/changes/archive/<YYYY-MM-DD>-texts-around-the-diff/`.
- [ ] Gates: `pnpm turbo run test --filter=@docket/ui --force` and the same for `entities`, `surfaces` and `storybook`; `pnpm i18n:parity`; then `pnpm gates` green on the last commit; hand its last line over for the PR body.
