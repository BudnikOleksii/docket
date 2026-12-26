# Tasks

Story: #40

The decisions that are not obvious are in `design.md`. Every new message lands in `en` and `uk` together. Characters in tests are written as escapes (`\u202E`), never as themselves.

Component (`packages/shared/ui/src/diff-file/`)

- [x] Test first (`parse-diff.test.ts`): a cut at a line break inside a hunk, a cut between two hunks (found by the counts of the file), too many lines, a head without counts, `\ No newline at end of file`, a text that does not start with a hunk, no diff. Correct the heads and counts of existing inputs that never matched their lines. Then the parser.
- [x] Test first: a test that reads `apps/api/fixtures/github/supertool/items/{229,231}/files.json` and shows each of the 15 and 12 files with `DiffFile`: the signs and texts of the rows are those of the `patch`, and no file has a mark. Add `packages/shared/ui/turbo.json` with these files as an input of `test`, as `packages/surfaces/turbo.json` does with the messages.
- [x] Test first: the function that finds hidden characters: one of each kind in `design.md`, a character above U+FFFF, and what is not hidden (tab, line break, combining accent, no-break space, Cyrillic and Hebrew letters). Then the function that counts them.
- [x] Test first (`DiffFile.test.tsx`): marks in a line (U+202E; U+2066 with U+2069; U+200B), in the context of a hunk, in a path (U+200B) and in the old path; the characters themselves are nowhere in the page. Then the mark and the context as a node.
- [x] Test first: the words for the number in the head, open and folded, exact and "at least"; no words for a file without such a character. Then the prop.
- [x] Test first: a cut diff shows the path, the counts and the content for this case, and no row. Then the prop.
- [x] Stories (`apps/storybook/src/stories/DiffFile.stories.tsx`), each light and dark: a file with marks in the path, the title of a hunk and lines, and a file with a cut diff. In `play`: the mark has a visible border, and Hebrew words around a U+202E stand from left to right in their stored order (compare the rectangles). A long line and a long path with marks do not get wider than 380 px. Correct the counts of `LongLine`.

Page (`packages/surfaces/src/item/`)

- [x] Test first (`ItemScreen.test.tsx`), in both languages: the number in the head of a file (1, 2 and 5 for the Ukrainian forms), "at least" for a cut diff and for a file without a diff, the mark in the title of a hunk inside `lang="en"`. Then `RiskyFile` and the messages.
- [x] Test first, in both languages: the sentence and the link of a cut diff, inside a hunk and between two. Then `RiskyFile` and the messages.
- [x] Test first, in both languages: the folded group of tests says how many of its files have hidden characters; a group without one says nothing. Then `FileGroup` and the messages.

Look

- [x] Run `item-look.spec.ts` by itself (`pnpm --filter @docket/e2e test:e2e --build src/specs/item-look.spec.ts`): no picture changes, because the recorded files have no hidden character and no cut diff.
- [x] Visual QA (`docs/ai/knowledge/visual-qa.md`) in both themes, both languages and at 1440 and 412 px, with mocked answers: marks in a path, a title of a hunk and lines; the group of tests folded and open; a cut diff; a long line with marks. In each: axe has no violation and nothing scrolls sideways. Hand the result over for the PR body.

Documents and proof

- [x] Update `packages/shared/ui/AGENTS.md` (`DiffFile`: the marks, the complete diff, what the caller gives). Name it in the `Knowledge delta:` line of the PR body.
- [x] Archive (`docs/sdd/spec.md` §9.3): apply the deltas to `item` and `design-system`, then move this folder to `docs/changes/archive/<YYYY-MM-DD>-the-diff-hides-nothing-from/`.
- [x] Gates: `pnpm turbo run test --filter=@docket/ui --force` and the same for `surfaces` and `storybook`; `pnpm i18n:parity`; then `pnpm gates` green on the last commit; hand its last line over for the PR body.
