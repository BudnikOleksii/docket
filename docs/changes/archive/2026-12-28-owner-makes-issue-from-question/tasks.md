# Tasks

Story: #89

The decisions that are not obvious are in `design.md`. Every new message lands in `en` and `uk` together; the texts are in the delta. Everything runs on recorded data or answers made by hand: no agent starts the live mode, calls port 4100 or creates an issue on GitHub. The API does not change.

Port and adapter

- [x] Test first (`create-backend-api.test.ts`): `createIssue` sends one `POST` with the three fields and the headers; a number is a success, each code of `ISSUE_REFUSAL_CODE` is returned, everything else rejects (a 500 without a code, a success without a number, no answer after 60 seconds). Then the port and the adapter.

Design system

- [x] Test first: `TextInput` with its delta; sizes, ring and both themes in the `play` function of its story.

Entities

- [x] Test first (`mark-item.test.ts`, `apply-mark.test.ts`): a mark with an issue number changes the question, or the item for the whole row, and the queue; a mark without one, and taking one back, leave the numbers.

Feature `issue-create`

- [x] Namespace `issueCreate` in `I18N_NAMESPACE`, both locales and `apps/web/src/i18n/messages.ts`.
- [x] Test first (`lib`): the first text (question, row, no merge commit, Markdown, a question that is a marker); the state of the button for each title, text, running attempt and failure of the repository; the message for each line of the table in `design.md`; the two addresses.
- [x] Test first (`api`): one request for one key, also for an address in another case; two keys side by side; no retry; success and failure after the page is gone.
- [x] Test first (`ui`): the button with its name, the link, the alert at the button; the dialog with every scenario of "Dialog for an issue" and every text of "An issue that is not confirmed" in both languages. Then the components.
- [x] Stories (`Features/IssueCreate`, both themes, phone and wide): dialog empty, with notes, running, refused, not known, number not kept in Ukrainian at 412 px; a question with the button, with the link and with an alert.

Screens

- [x] `mark-server.ts` also creates issues and keeps their numbers when a mark is taken back; `ItemScreenProps` and the other helpers get `createIssue`.
- [x] Test first (`MergedContent.test.tsx`, `ItemScreen.test.tsx`): the changed scenarios of `item`; the existing tests that find no button on the page of a merged pull request.
- [x] Test first (`ItemScreen.issue.test.tsx`): every scenario of "One request for an issue", "After the creation of an issue", "The typed issue stays" and "Focus after the dialog of an issue"; from "An issue that is not confirmed" the ones where the answer for the pull request changes or the dialog is closed. Then `Questions`, the panel, `ItemDecision` and `main`.

Browser (`apps/e2e`)

- [x] `issue.spec.ts` with `test` of `own-api.ts`: an issue from the first question of #196, opened from the queue, with a reload and "1 / 10" in the queue; one from #131; the keyboard only; a double click on "Create issue" sends one `POST`; `NOT_KNOWN` and `NOT_STORED` with `page.route`; the dialog at 412 px with axe and no sideways scroll.
- [x] `item.spec.ts` and `seen.spec.ts` where the new button changes them (names of buttons, stops of Tab).
- [x] The pictures `merged-*` change; delete them, let the run write them and look at each. No other picture changes. Run each changed spec by itself.
- [x] Visual QA (`docs/ai/knowledge/visual-qa.md`) in both themes and both languages at 1440 and 412 px next to `merged.html`: #196 with buttons, a link and an alert; #131 as a row, seen and with the link; the dialog empty, with a note, running and with each kind of alert. axe and the sideways scroll on each. Hand the differences over for the PR body; known ones: the dialog has no mockup, the name of the button, no sentence under the heading of the questions.

Documents and proof

- [x] Update what is no longer true: root `AGENTS.md` ("no screen offers it yet", the list of features), `docs/architecture.md` (the features, "No screen uses it yet" at the route), `AGENTS.md` of features, entities, surfaces, ui and e2e. Name them in the `Knowledge delta:` line of the PR body.
- [x] Archive (`docs/sdd/spec.md` §9.3): apply the deltas to `decisions`, `item` and `design-system`; the purpose of `decisions` no longer says that no screen offers the issue. Then move this folder to `docs/changes/archive/<YYYY-MM-DD>-owner-makes-issue-from-question/`.
- [x] Gates: `pnpm turbo run test --filter=@docket/features --filter=@docket/surfaces --filter=@docket/entities --filter=@docket/ui --filter=@docket/adapter-backend-api --filter=@docket/storybook --force`; `pnpm lint:arch` with `packages/lint-config/architecture-limits.json` unchanged; then `pnpm gates` green on the last commit; hand its last line over for the PR body.
