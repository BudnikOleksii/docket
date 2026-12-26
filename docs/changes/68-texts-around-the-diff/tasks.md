# Tasks

Story: #68

The decisions that are not obvious are in `design.md`. Hidden characters in tests, stories and mocks are written as escapes (`\u202E`), never as themselves. A test that a character is gone reads the `textContent` of the whole container, not only the mark.

Rule and mark (`packages/shared/ui/src/hidden-characters/`)

- [ ] Move `hidden-characters.ts`, its test, `MarkedText.tsx` and its style sheet out of `diff-file/`, and correct every import, also the one of `getHiddenCharacterCount` in `packages/surfaces/src/item/ui/FileGroup.tsx`. No test changes but for its imports.
- [ ] Test first (`hidden-characters.test.ts`): the rule for a text: no mark for a tab, U+000A, U+000D with U+000A, and the four whole emoji; marks for a lone U+000D, for U+200D and U+FE0F outside an emoji, after U+1F469 before `x`, and for tag characters that are no flag. The rule for a diff still marks U+FE0F in "⚠️" and U+000D at the end of a line. Then the second reader of the one pattern.
- [ ] Test first: whether a text has a hidden character, by the rule for a text: no for an empty text, a tab, U+000D with U+000A and the whole emoji; yes for U+200B, U+FEFF and a lone U+000D. Then the function, from the second reader.
- [ ] Test first: the plain text with codes. Then the function.
- [ ] Test first (`MarkedText.test.tsx`): the scenarios "Marks in a plain text" and "Line break and tab"; in `DiffFile.test.tsx` "An emoji in a diff". Then `MarkedText` with the rule for a text as its default, and `DiffFile` and `DiffTable` with the one for a diff.

Markdown (`packages/shared/ui/src/markdown-line/`, `markdown-text/`)

- [ ] Test first (`MarkdownLine.test.tsx`): the scenario "Line with a hidden character", with a raw hidden character in each kind of place: plain text, bold, italic, code, the words, the address and the title of a link, a bare address, a refused address, the description of an image, HTML. Each gives the exact source with its mark and no element of Markdown, also with `isWithoutLinks`. Also "A lone U+000D" and "Only a hidden character". Then the text as written in `MarkdownLine`, with its style, chosen on the original text by the shared function.
- [ ] Test first (`MarkdownText.test.tsx`): the scenario "Text with a hidden character", with a raw hidden character in each kind of block: paragraph, both kinds of heading, item, item with a box, quote, code block and its language, head cell, body cell, a cell that the head does not have, HTML. Also "A lone U+000D" and "Only a hidden character". Then the text as written in `MarkdownText`, before the lexer and before the early return.
- [ ] Test first, in both test files: the scenario "Character reference" (plain text, bold, the words of a link; in `MarkdownText` also a heading, a head cell and a body cell; the element and the `href` are those of the same text without the reference), "Character reference that stays as written", and "An emoji that Markdown splits". Then the `text` token in `MarkdownTokens` goes through `MarkedText`. `checkHasText`, `checkIsShown`, `MarkdownTable` and `MarkdownBlocks` do not change.
- [ ] Test, in both test files: a text whose only special characters are whole emoji stays Markdown without a mark, also with "⚠️" in the title of a link; in `MarkdownText.test.tsx` the scenario "Line breaks of a report", where U+000D with U+000A gives the same HTML as U+000A. They may pass at once; keep them. The existing tests of both components stay green unchanged.

List of items (`packages/shared/ui/src/item-list/`)

- [ ] Test first (`ItemList.test.tsx`): U+200B in the id, the text, the note, a linked proof and one without an address; the `href` is unchanged. Then `ItemList`.

Queue (`packages/entities/src/item/ui/`)

- [ ] Test first (`WaitingCard.test.tsx`, `QueueRow.test.tsx`, `QuietPullRequest.test.tsx`): U+202E in each title, inside `lang="en"`; "⚠️ 👩‍💻" without a mark. Then the three components.
- [ ] Test first, in both languages: U+200B in the ids of the three reasons with ids, in a directory and in the name of a spec; the existing titles of the reasons stay as they are. Then `ReasonText`, `WaitingReasonText` and `<names>` and `<paths>` in both `item.json`.
- [ ] Test first (`QueueRow.test.tsx`, `WaitingCard.test.tsx`): the scenario "Hidden character in a question and in a sentence": the question with its asterisks and nothing bold, the sentence with its brackets and its address and no link of its own, each with the mark. It may pass at once through `MarkdownLine`; keep it.

Pages (`packages/surfaces/src/item/`)

- [ ] Test first: U+202E in the title of an open pull request (`ItemScreen.test.tsx`), a merged one (`MergedContent.test.tsx`) and an open issue (`OpenIssueContent.test.tsx`), each with and without a reason, and in the title of the pull request of the issue. Then the three heads.
- [ ] Test first: U+200B in the reasons of the three pages, in a changed spec, and in the id, the text and the reason of a deviation. Then `ChangedSpecs` and `Deviations`.
- [ ] Test first: U+200B in a question and its heading (`MergedContent.test.tsx`), in a requirement with its proofs on the open and on the merged page (`StoryReview.test.tsx`, `MergedContent.test.tsx`).
- [ ] Test first (`AgentComment.test.tsx`): the scenario "Characters in a report", on both pages.
- [ ] Test first (`ItemScreen.test.tsx`): the main heading for an unknown name with U+202E, the label of the skeleton with U+200B, and the API asked with the raw values. Then `ItemContent`, `ItemNotKnown` and `ItemSkeleton`.
- [ ] Search `packages/entities/src`, `packages/surfaces/src` and `apps/web/src` once more for a text of the answer that does not go through `MarkedText`, `MarkdownLine`, `MarkdownText` or `ItemList`. A text that Docket writes itself, a repository name of the answer (the API checks its characters) and a number need nothing.

Stories (`apps/storybook/src/stories/`)

- [ ] `MarkdownLine.stories.tsx` and `MarkdownText.stories.tsx`, two stories each, in light and dark: a text as written, with a line break, source of Markdown, a long word and marks; and a rendered Markdown text with marks from character references (`&#x200b;`), in `MarkdownText` in a paragraph, a heading and a cell. In `play`: each mark has a visible border; Hebrew words around a U+202E in the text as written stand from left to right in their stored order (compare the rectangles, as in `DiffFile.stories.tsx`); with the long word nothing gets wider than the container. No axe violation.

Browser (`apps/e2e`)

- [ ] `item.spec.ts`: the title of the tab for `/owner/super%E2%80%AEtool/229`. Then the route in `apps/web` with the function from `surfaces`. Run this spec by itself.
- [ ] Run `queue-look.spec.ts` and `item-look.spec.ts`, each by itself: no picture changes. The only hidden character in the recorded files is in the body of #165, which no screen shows.
- [ ] Visual QA (`docs/ai/knowledge/visual-qa.md`) in both themes, both languages and at 1440 and 412 px, with mocked answers: the queue with marks in a card, a row, a question and an open quiet line; the page of a stopped story with marks in the title, a deviation and a report that is shown as written, with the source of a table and a long word; and the same page with a rendered report that has a code block and a table, whose marks come from character references in a paragraph and a cell. In each: axe has no violation and nothing scrolls sideways, also with a title of many marks in a row. Hand the result over for the PR body.

Documents and proof

- [ ] Update `packages/shared/ui/AGENTS.md` (where the rule and `MarkedText` are, the two readers, that a line or a text of Markdown with a hidden character is shown as it is written, and that the lexer of `marked` stays unchanged), `packages/entities/AGENTS.md` (a text from GitHub goes through `MarkedText`) and `packages/surfaces/AGENTS.md` if it says something that is no longer true. Name them in the `Knowledge delta:` line of the PR body.
- [ ] Archive (`docs/sdd/spec.md` §9.3): apply the deltas to `design-system`, `item` and `queue`, then move this folder to `docs/changes/archive/<YYYY-MM-DD>-texts-around-the-diff/`.
- [ ] Gates: `pnpm turbo run test --filter=@docket/ui --force` and the same for `entities`, `surfaces` and `storybook`; `pnpm i18n:parity`; then `pnpm gates` green on the last commit; hand its last line over for the PR body.
