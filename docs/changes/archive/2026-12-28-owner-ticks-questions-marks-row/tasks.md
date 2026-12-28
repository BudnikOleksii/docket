# Tasks

Story: #84

The decisions that are not obvious are in `design.md`. Every new message lands in `en` and `uk` together; the texts are in the delta. Everything runs on recorded data or answers made by hand: no agent starts the live mode or calls port 4100. The API does not change.

Port and adapter

- [x] Test first (`create-backend-api.test.ts`): `markSeen` and `unmarkSeen` send one `PUT` or `DELETE` with `{}` and the headers; 204 is a success, each refusal of `SEEN_REFUSAL_CODE` is returned, everything else rejects (a 500, an error that cannot be read or has another code, no answer after 10 seconds). Then the port and the adapter.

Design system (`packages/shared/ui`, with stories in both themes)

- [x] Test first: `Checkbox` with its delta; sizes, ring and colours in the `play` function, a new colour also in the contrast table.
- [x] Test first (`Disclosure.test.tsx`): it can be opened from outside, and the user can close it again.
- [x] Test first (`DecisionPanel.stories.tsx`, "Focus above the bar"): a checkbox of the content that gets the focus is above the bar. Then `input` in the scroll margin.

Entities

- [x] Test first (`lib`): the changed item and the changed queue after a tick, a tick taken back, the last tick, "Seen" and "Bring back" (`design.md`, "Changing the stored answers"); two repositories with the same number, two time zones, a row that is not in the queue.
- [x] Test first (`api`): the same on the query cache: an older answer that arrives later changes nothing, an address in another case, no stored item, no stored queue, the queue asked for again from another page.
- [x] Test first (`QueueRow.test.tsx`, `QuietPullRequest.test.tsx`): progress, the word "Seen", the slot for the button and the one for the message, which also stands without a button. Then both components.

Feature `item-mark-seen`

- [x] Namespace `itemMarkSeen` in `I18N_NAMESPACE`, both locales and `apps/web/src/i18n/messages.ts`.
- [x] Test first (`lib`): the stored questions with pending marks over them, several of one question included; which failures are still shown: a failed `PUT` followed by a `DELETE` that succeeds is none, a refusal of a whole row stays when the answer looks as wanted, no answer does not.
- [x] Test first (`api`): the mutation: order within one question, two questions at the same time, sent while offline, no retry, success and failure after the page is gone.
- [x] Test first (`ui`): the button in both directions, running, a second press, a click with `detail: 2` that does nothing in both directions (`design.md`, "Double click"), both messages of a failure in both languages; the panel with progress, with the button, seen, each with its explanation or none, with a message next to the progress, with a message alone, and none at all without a reason. Then the components.
- [x] Stories (`Features/…`, both themes, phone and wide): progress, "Seen", running, seen, not saved in Ukrainian at 412 px.

Screens

- [x] Test first (`groupQuestions`, `MergedContent.test.tsx`): the questions keep their key and their tick in the groups; each has a checkbox named by it, also with a hidden character and with a link.
- [x] Test first (`ItemScreen`): every scenario of "Tick the questions on the page", "A mark that is not saved" and the page parts of "Mark a row as seen" and "Bring a row back"; no panel on a quiet pull request without a message. For `HAS_QUESTIONS`, `NOT_A_ROW` and `KEY_NOT_KNOWN` the API made by hand gives the changed pull request in its next answer: the message stays and has the focus. For `ITEM_NOT_KNOWN` the next answer does not know the pull request: the page of an unknown item with the message, which has the focus, and no button. A double click on a checkbox sends `PUT`, then `DELETE`.
- [x] Test first (`QueueScreen`): the button in rows without questions only, the move into the quiet line, "Bring back", the messages in the row and in the entry, a failed refresh after it. For `HAS_QUESTIONS` and `NOT_A_ROW` the next answer of the queue has the changed pull request: the message stays without the button, the quiet line opens, and the title or the next place has the focus; a pull request that is gone (`ITEM_NOT_KNOWN`) leaves no message, and the next place has the focus. With two seen entries, a click with `detail: 2` on "Bring back" of the second one after the first came back sends nothing; this is the proof of the guard in the quiet line.
- [x] Test first (`QueueScreen`): every scenario of "Focus and place after a mark" but the place in the window; also a row that a refresh moves. Then the hook.

Browser (`apps/e2e`)

- [x] The fixture `own-api.ts` gives each test its own database (`design.md`, "e2e"), and passes on `PUT`, `DELETE` and an answer 204 without a body. `approve.spec.ts` and `answer.spec.ts` stay green.
- [x] `seen.spec.ts` with `test` of `own-api.ts`: tick the 10 questions of #196 from the queue, go back, find it in the quiet line, bring it back with "0 / 10"; #131 seen in the queue, after a reload, and back, with the focus each time; the same on the page of #131; the keyboard only; the double clicks: "Seen" of #226 in the queue, "Bring back" of #226 in the quiet line with #228 seen below it, "Seen" and then "Bring back" on the page of #131, each once with `dblclick()` and once with the second click after the confirmation (`design.md`, "Proof of it"), with the `PUT` and `DELETE` requests counted (the case in the quiet line shows only the result, one `DELETE` and #228 still seen: its second click does not land on the button of #228); the place of the queue in a window 400 px high; a tick with an API that does not answer (`page.route`).
- [x] `queue.spec.ts` (`tabToQuietLine` has two more stops) and `item.spec.ts` where the delta changes them.
- [x] The pictures `queue-*` and `merged-*` change; delete them, let the run write them and look at each. `item-*`, `requirements-*` and `stopped-*` do not change. Run each changed spec by itself.
- [x] Visual QA (`docs/ai/knowledge/visual-qa.md`) in both themes and both languages at 1440 and 412 px next to `merged.html` and `queue.html`: the queue with rows, progress and an open quiet line with a seen row; the page with no, some and all ticks, with "Seen", seen, focus, not saved, on the page and in a row. axe and the sideways scroll on each. Hand the differences over for the PR body; known ones: no "Issue", "Open on GitHub" stays in the head, no sentence under the heading of the questions, no "The rest stays in the queue." beside the progress on a narrow window, the name of a checkbox.

Documents and proof

- [x] Update what is no longer true: root `AGENTS.md` (two sentences: the screens now mark; the list of features), `docs/architecture.md` (the features, "No screen uses it yet" at the route), the `AGENTS.md` of features, entities, surfaces, ui and e2e (database of a test, the pictures). Name them in the `Knowledge delta:` line of the PR body.
- [x] Archive (`docs/sdd/spec.md` §9.3): apply the deltas to `decisions`, `queue`, `item` and `design-system`; the purpose of `decisions` no longer says that the marks have no screen, and the one of `queue` no longer that it only shows. Then move this folder to `docs/changes/archive/<YYYY-MM-DD>-owner-ticks-questions-marks-row/`.
- [x] Gates: `pnpm turbo run test --filter=@docket/features --filter=@docket/surfaces --filter=@docket/entities --filter=@docket/ui --filter=@docket/adapter-backend-api --filter=@docket/storybook --force`; `pnpm lint:arch` with `packages/lint-config/architecture-limits.json` unchanged; then `pnpm gates` green on the last commit; hand its last line over for the PR body.
