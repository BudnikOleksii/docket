# Tasks

Story: #53

The decisions that are not obvious are in `design.md`. Every new message lands in `en` and `uk` together.

Contract (`apps/api`)

- [x] Test first (`test/integration/live-item.integration.spec.ts`): an issue without a waiting label and without a pull request, with a deviation in its comments, has an empty `deviationList`, and its comments were not asked for. It passes at once, because the behaviour exists.
- [x] The description of `deviationList` in `open-issue-response.dto.ts` names this limit. Then `pnpm generate:client`; commit the generated files.

Line without links (`packages/shared/ui`)

- [x] Test first (`MarkdownLine.test.tsx`): the five lines of the scenario "Line without links". The existing tests stay green unchanged. Then the prop.

Card (`packages/entities`)

- [x] Test first (`WaitingCard.test.tsx`): the link of each of the six cases in "Where a card leads" goes to the page in Docket; the existing cases that expect an address of GitHub change. Then remove `check-is-pull-request.ts` and its test.
- [x] Test first: the sentence of the report with bold, italic, code and a link, and the HTML in it as text. Then `MarkdownLine` without links inside the quotes.

Page (`packages/surfaces/src/item/`; `prepareOpenIssue` in `test/prepare-item.ts` takes overrides)

- [x] Test first: the head of an open issue in both languages: reason, title, name, since when, pull request with its link and title, link to GitHub; then without a reason and without a pull request. The test "is also an open issue, which has no page yet" goes away. Then the head, the prop `ItemLink` of `ItemScreen` and the route in `apps/web`.
- [x] Test first: old data of an open issue, as for a pull request.
- [x] Test first: the deviations: text as a line of Markdown, reason as a Markdown text, a text that is not known, no deviation, `lang="en"` on the texts of GitHub only.
- [x] Test first: the comment of the agent on an issue: a report, a question with `needs input`, time and link, the levels of its headings, HTML and a `javascript:` link, no comment.
- [x] Test first: the same comment on an open pull request, with "agent stopped" and with "question to answer", above the risky lines and the requirements; and no such section with another reason.
- [x] Test first: nothing found, with the reason "agent stopped" and without a reason, in both languages.

Browser (`apps/e2e`)

- [x] `queue.spec.ts`: the card of #230 leads to `/owner/supertool/230`, and its sentence has `A2` in a `code` element and no backtick.
- [x] `item.spec.ts`: open #230 from the scrolled queue and go back with the link and with the back button; `A2` with its text, the report with its three options and its link; the link to #231 opens its page at the top.
- [x] `item-look.spec.ts`: #230 in both themes, both languages, 1440 and 412 px, as `stopped-*`, with axe and the sideways scroll. The eight pictures of the queue change with the code in the card: delete them and let the run write them. Look at each of the sixteen files. The other pictures do not change. Run each changed spec by itself.
- [x] Visual QA (`docs/ai/knowledge/visual-qa.md`) in both themes, both languages and at 1440 and 412 px, next to `stopped.html`: #230 as a whole page, the card in the queue, keyboard focus on the links; and with mocked answers a text that is not known, nothing found, a question, and a stopped pull request with a report and risky lines. Hand the differences over for the PR body.

Documents and proof

- [x] Update what is no longer true: root `AGENTS.md` (the pages), `docs/architecture.md` (the API row says that an open issue has no page yet), `packages/shared/ui/AGENTS.md` (`MarkdownLine`), `packages/entities/AGENTS.md` (`check-is-pull-request.ts`, only a pull request has a page, the exception for Markdown), `packages/surfaces/AGENTS.md`, `apps/e2e/AGENTS.md` (four pictures of an item page). Name them in the `Knowledge delta:` line of the PR body.
- [x] Archive (`docs/sdd/spec.md` §9.3): apply the deltas to `item`, `queue` and `design-system`. In the purpose of `item` replace "An open issue has no page yet." with what its page shows. Then move this folder to `docs/changes/archive/<YYYY-MM-DD>-page-of-a-stopped-story/`.
- [x] Gates: `pnpm turbo run test --filter=@docket/ui --force` and the same for `entities`, `surfaces` and `api`; `pnpm i18n:parity`; then `pnpm gates` green on the last commit; hand its last line over for the PR body.
