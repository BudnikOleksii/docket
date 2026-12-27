# Tasks

Story: #32

The decisions that are not obvious are in `design.md`. Every new message lands in `en` and `uk` together. Everything runs on recorded data, the local GitHub or answers made by hand: no agent starts the live mode, calls port 4100 or posts a comment to GitHub.

Queue

- [x] Test first (`waiting-list.spec.ts`): "Answered pull request", each scenario, the card of its story included; `item.service.spec.ts`: the page keeps the reason. Then the rule, used by the list of the queue only.

Codes, table, limits

- [x] `packages/shared/config/src/decision/`: the codes and states of `design.md`, "The answer of the API", the start of a marker and the largest length of a comment. Test first: the one function that says whether a text can be sent (empty, U+200B, marker, length with emoji); the pipe and the page both use it.
- [x] The kind, the two results and the nullable `head_sha`, then `pnpm --filter @docket/api db:generate`. Extend `migrations.integration.spec.ts`: rows of approvals from before stay.
- [x] Test first (`writing-requests.integration.spec.ts`): 65,536 Cyrillic letters pass the parser, and a refused origin still gets 403 before the body is read. Then the limit in `configureApplication`.

Test helpers (`apps/api/test/helpers/`)

- [x] The local GitHub answers `GET …/issues/{n}` (with `pull_request` for a pull request and the state), plays the comment (201 with id, author, time and text) and the removal of a label from an issue. A helper like `useWritableGitHub` allows exactly the two new writes; the one of the approval stays as strict as it is.

Gateway (`apps/api/src/modules/github/`, a risky path)

- [x] Test first: the write client for one answer (delta of `operations`), with every status of `design.md`, "The steps", the time limit, redirects, and a label name that cannot be in an address. The test names the four writes of Docket, two for each client, and nothing else; the reading client still refuses everything but `GET`.
- [x] Test first: the live change of one item: fresh reading of an issue and of a pull request, the two writes, the stored item with its `readAt`, one change at a time together with approvals, no request during a limit, the shutdown waits.
- [x] Test first (`fixture-github-gateway.spec.ts`): the same in memory; a comment and an approval of #229 both stay.

Module `decision` (a risky path)

- [x] Test first: the service with the steps against a gateway made by hand: every refusal, every state of the comment and the label, `body: null` with the label set and answered, set and not answered, and gone already (a success without a write, also when comments and events were not read), the row of the attempt.
- [x] Test first: the pipe for the body and the controller with its statuses and DTOs in OpenAPI.
- [x] Integration specs with PostgreSQL: live mode against the local GitHub for every scenario of the delta that names GitHub, among them "The label is gone before the second attempt" with a `DELETE` that removes the label and breaks the connection, and recorded data (#230, #229, a new application). Extend `token.integration.spec.ts`: neither the token nor the text of the comment is in an output or in a row of `decision`.
- [x] Contract test: after a comment through the API `listHumanCommentList` and `checkIsInputAnswered` of `scripts/afk` count it as the owner's; the start of a marker is the one of `markers.mjs`.
- [x] `pnpm generate:client`; commit both generated directories. A second run changes nothing.

Port and adapter

- [x] Test first (`create-backend-api.test.ts`): `commentOnItem` sends one `POST` with the text unchanged and the headers; it returns the success and each refusal, rejects for everything that cannot be read, and has the limit of 60 seconds.

Design system (`packages/shared/ui`, each with its story in both themes)

- [x] Test first: `Textarea`. Then the component; its colours are in the contrast table.
- [x] Test first: `Dialog`, with `play` functions for the focus, Escape, Tab and the low window. Then the component.

Features and entities

- [x] Move the shared helpers of the stored queue and item to `@docket/entities` with their tests; the approval stays green without a change of its tests of behaviour.
- [x] Namespace `itemAnswer` in `I18N_NAMESPACE`, both locales and `apps/web/src/i18n/messages.ts`.
- [x] Test first (`lib`): the drafts (one per item, address in any case), and the state of the panel from plain inputs.
- [x] Test first (`api`): the mutation: one request for two calls in the same tick, sent while offline, no retry; the card, the draft and the stored item after a success, a partial success and a failure, also when the page is gone.
- [x] Test first (`ui`): form, running, every message of the delta in both languages, "Try again" with `body: null`, the dialog, `AnsweredMessage`. Then the components.
- [x] Stories (`Features/…`, both themes, phone and wide): stopped, question, pull request beside the approval, running, partial success, not posted, not known, the dialog, and the longest Ukrainian message in the bar at 412 × 915 px.

Screens

- [x] Test first (`ItemScreen`): which pages have which action; the text over a refresh, the way to the queue and a change of the reason; approval and comment in one panel. The tests that expect no panel or no button on these pages change with the delta of `item`.
- [x] Test first (`QueueScreen`): the message of an answer and the focus. Then `last-approval.ts`, the two routes and the drafts of the tab.

Browser (`apps/e2e`)

- [x] `answer.spec.ts` with `test` of `own-api.ts`: answer #230 from the scrolled queue with the mouse; with the keyboard only; at 412 px through the dialog, with the focus in and out; a comment on #229; the text after a visit to the queue. With an answer made in the test: the label stays, then "Try again" sends `body: null`.
- [x] `item-look.spec.ts`: the pictures `item-*`, `requirements-*` and `stopped-*` change; delete them, let the run write them and look at each. `merged-*` and `queue-*` do not change. Run each changed spec by itself.
- [x] Visual QA (`docs/ai/knowledge/visual-qa.md`) in both themes and both languages at 1440 and 412 px next to `stopped.html` and `approve.html`: stopped story, question, pull request with and without approval, focus, running, partial success, not posted, not known, the dialog, the queue with the message. axe and the sideways scroll on each. Hand the differences over for the PR body; a known one: no name of the label.

Documents and proof

- [x] Update what is no longer true: root `AGENTS.md` (approving is no longer the only write), `docs/architecture.md` (packages, the route, `decision`, "Writing to GitHub", the rights and the write clients in "Token and safety", "Not verified"), `docs/brief.md` if it says when a pull request waits, `apps/api/AGENTS.md` (route, client, rights of the token, how to call it by hand on port 4001), the `AGENTS.md` of features, entities, surfaces, ui and e2e, `docs/ai/knowledge/testing.md` (helpers). Name them in the `Knowledge delta:` line of the PR body.
- [x] Archive (`docs/sdd/spec.md` §9.3): apply the deltas to `decisions`, `operations`, `queue`, `item` and `design-system`; the purpose of `decisions` also names the comment. Then move this folder to `docs/changes/archive/<YYYY-MM-DD>-the-owner-answers/`.
- [x] Gates: `pnpm turbo run test --filter=@docket/api --filter=@docket/features --force`; `pnpm lint:arch` with `packages/lint-config/architecture-limits.json` unchanged; then `pnpm gates` green on the last commit; hand its last line over for the PR body.
