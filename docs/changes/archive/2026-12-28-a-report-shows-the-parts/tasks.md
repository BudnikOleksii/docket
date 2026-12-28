# Tasks

Story: #72

The decisions that are not obvious are in `design.md`. The scenarios are in `specs/design-system/spec.md`.

Titles (`packages/shared/ui/src/markdown-line/`)

- [x] Test first (`MarkdownLine.test.tsx`): the scenarios "Title of a link and of an image" and "Title that adds nothing", with the text of the whole line and the text and `href` of each link. Then the title behind the link in `MarkdownTokens` and `MarkdownLink`.
- [x] Two existing tests, both called "stays Markdown without a mark when it has only whole emoji", have a link with the title `⚠️` and expect that it is not shown, so the step above turns them red. Change only their expected text: in `MarkdownLine.test.tsx` the whole line ends in ` a (⚠️)` instead of ` a`, in `MarkdownText.test.tsx` the item reads `👩‍💻 a (⚠️)` instead of `👩‍💻 a`. The link keeps its text and its `href`, and the list of marks stays empty.
- [x] Test first: the scenario "Title of an image inside a link", also with the image in bold. Then the title of the inner image, and the titles behind the address when the link has no words.
- [x] Test first: the scenarios "Title in a line without links" and "Marks in a title". They may pass at once; keep them.
- [x] Test first (`MarkdownText.test.tsx`): the scenario "Title in a text". It may pass at once; keep it.

Code blocks (`packages/shared/ui/src/markdown-text/`)

- [x] Test first: the scenarios "Words of a code block" and "Code block without words". Then the line above the block in `MarkdownBlocks`, with its style in `MarkdownText.module.scss`.

Tables (`packages/shared/ui/src/markdown-text/`)

- [x] Test first, for a new pure function that counts the cells of a row: the rows of the scenario "Cells of a row", an empty line, a row without outer pipes, one with an empty first cell (`|| c |`), and the comparison with `marked` that `design.md` describes. Then the function.
- [x] Test first (`MarkdownText.test.tsx`): the scenarios "Row with more cells than the head", "Cells of a row" and "Row with fewer cells than the head". An escaped `|` and a `|` in code each stand once in a row with as many cells as the head and once in a row with one more. Then the choice between the table and the table as written in `MarkdownBlocks`; `MarkdownTable` does not change.
- [x] All other existing tests of both components stay green unchanged (behaviour 4); only the two named under "Titles" change.

Stories (`apps/storybook/src/stories/`)

- [x] `MarkdownText.stories.tsx`: a story with the three parts, in light and dark, in a container 380 px wide, each part with a long word and the words of the code block with two spaces in a row; `play` checks the scenario "Look of the three parts". `MarkdownLine.stories.tsx`: a story with the title of a link, of an image and of an image inside a link, in light and dark, with a long title that wraps. No axe violation. The code block of `EveryElement` now has "ts" above it; its checks stay.

Browser

- [x] Run `queue-look.spec.ts` and `item-look.spec.ts`, each by itself: no picture should change. If one does, look at it, and hand its name and the reason over for the PR body.
- [x] Visual QA (`docs/ai/knowledge/visual-qa.md`) in both themes at 1440 and 412 px: the page of a stopped story with a mocked report that has the three parts, each also with a long word. axe has no violation and the page does not scroll sideways. Look also at a card of the queue whose sentence has a link with a title. Hand the result over for the PR body.

Documents and proof

- [x] Update `packages/shared/ui/AGENTS.md`: a title, the words of a code block and a row with too many cells. Name it in the `Knowledge delta:` line of the PR body.
- [x] Archive (`docs/sdd/spec.md` §9.3): apply the delta to `docs/specs/design-system/spec.md`, then move this folder to `docs/changes/archive/<YYYY-MM-DD>-a-report-shows-the-parts/`.
- [x] Gates: `pnpm turbo run test --filter=@docket/ui --force` and `pnpm turbo run test --filter=@docket/storybook --force`; then `pnpm gates` green on the last commit; hand its last line over for the PR body.
