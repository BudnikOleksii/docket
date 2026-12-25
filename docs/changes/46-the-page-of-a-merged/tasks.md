# Tasks

Story: #46

No change of the API, the contract or the recorded files. Where things are and why: `design.md`. Every text lands in `en` and `uk` together; the words are in the deltas.

Line of Markdown (`packages/shared/ui`, `apps/storybook`)

- [ ] Add `marked` with an exact version to `@docket/ui` (`design.md`, "Reading Markdown").
- [ ] Test first (`MarkdownLine.test.tsx`): each scenario of "Line of Markdown" in the delta of `design-system`; also `http:x.example` and marks inside the text of a link. Then `MarkdownLine`.
- [ ] Its story in both themes; the `play` function checks the wrap at 380 px, and that a link inside a text is told apart by more than its colour.

Rows of the queue (`packages/entities`, `packages/surfaces/src/queue/`)

- [ ] Test first (`QueueRow.test.tsx`, `QuietPullRequest.test.tsx`): the title is an `ItemLink`, no longer a link to GitHub; the title of a quiet one keeps `lang="en"` on an element inside the link. Pass `ItemLink` down through `MergedSection` and `QueueDay`.
- [ ] Test first (`QueueRow.test.tsx`): Markdown and HTML in the first question, inside the quotes; a title with Markdown stays plain text. "shows HTML and Markdown of a question as text" changes.
- [ ] Test first (`Disclosure.test.tsx`, `QueueScreen.test.tsx`): a quiet line that was open is open when the queue is mounted again, a closed one is closed (`design.md`, "Quiet line that stays open").

Page of a merged pull request (`packages/surfaces/src/item/`)

- [ ] `prepareMergedItem` of `test/prepare-item.ts` takes overrides. Test first: `ItemContent` shows the page of a merge instead of `ItemNotKnown`; the two tests of `ItemScreen.test.tsx` that expect "Docket does not know" for a merge change, also the one of an open page that becomes merged.
- [ ] Test first: the head in both languages: first reason, title, other reasons, time of the merge, four states of the review, files with and without lines, link to GitHub.
- [ ] Test first: the quiet one, with the sentence and its title once.
- [ ] Test first: the questions in groups, also without a heading and with the same heading twice; a `<script>` tag and a `javascript:` link in a question.
- [ ] Test first: the changed specs with their links, and neither list nor heading without the reason.
- [ ] Test first: a deviated item with text and note, and a done one that is not shown.
- [ ] Test first: "merged past the review" with and without a review, both cases of "the review cannot be read", and both reasons with one link.

Browser (`apps/e2e`)

- [ ] `queue.spec.ts`: #190, #222 and #224 link to their pages in Docket.
- [ ] `item.spec.ts`: from the row of #196 to its page with 10 questions, `categories` and `settings`; #219 with its sentence; from the open quiet line to #219 and back, with the link and with the back button. Run both specs by themselves.
- [ ] `item-look.spec.ts`: #196 as `merged-*` in both themes, both languages, 1440 and 412 px, with axe and the sideways scroll; it has nothing folded to open. Look at each of the eight new files. Run `queue-look.spec.ts` too: a baseline of the queue may change only in the row of #195 (bold) and the row of #203 (two code spans), with the line wraps that follow from them. The card of #230 keeps its backticks: its text is no question.
- [ ] Visual QA as `docs/ai/knowledge/visual-qa.md` says, in both themes, both languages and at 1440 and 412 px, next to `merged.html`: #196, #131, #219, the rows of #195 and #203 in the queue, keyboard focus on the links, and with mocked answers a deviated item, a review that cannot be read, and a question with bold, italic, code and a link. Hand the differences over for the PR body (`design.md`, last section).

Documents and proof

- [ ] Update what is no longer true: root `AGENTS.md` (what the screens show), `packages/shared/ui/AGENTS.md`, `packages/entities/AGENTS.md` (a text from GitHub is plain text), `packages/surfaces/AGENTS.md`, `apps/e2e/AGENTS.md` (three pictures of an item page), `docs/architecture.md` (`marked` in "Libraries"). Name them in the `Knowledge delta:` line of the PR body.
- [ ] Archive (`docs/sdd/spec.md` §9.3): apply the deltas to `item`, `queue` and `design-system`; the purpose of `item` no longer says that a merged pull request has no page. Then move this folder to `docs/changes/archive/<YYYY-MM-DD>-the-page-of-a-merged/`.
- [ ] Gates: `pnpm turbo run test --filter=@docket/ui --force` and the same for `entities`, `surfaces` and `storybook`; `pnpm lint:arch` with `packages/lint-config/architecture-limits.json` unchanged; `pnpm i18n:parity`; then `pnpm gates` green on the last commit; hand its last line over for the PR body.
