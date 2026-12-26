# Tasks

Story: #31

The decisions that are not obvious are in `design.md`. Every new message lands in `en` and `uk` together. Everything runs on recorded data or answers made by hand: no agent starts the live mode or calls port 4100.

Port and adapter

- [ ] Test first (`create-backend-api.test.ts`): `approveItem` sends one `POST` with the full SHA, JSON and `X-Docket-Request: 1`; it returns the confirmation and each refusal (404, 409, 502); it rejects for 400, 403, 500, a 409 without a known code and a broken connection; it has its own limit of 60 seconds while the others keep 10. Then the port in `@docket/core` and the adapter over the generated `DecisionApiService`.

Design system (`packages/shared/ui`, each with its story in both themes)

- [ ] Test first (`Button.test.tsx`, `play` function): disabled with the focus. Then the button.
- [ ] Test first (`Alert.test.tsx`, story): the tone success. Then the tone; its colours are in the contrast table.
- [ ] Test first (`play` functions at 1440, 1024, 1023 and 412 px): `DecisionPanel` beside the content and as a bar, at the start and the end of the scroll, and the focus above the bar. Then the component.

Package `@docket/features`, slice `item-approve`

- [ ] Create the package like `@docket/entities`: `package.json`, `tsconfig.json`, `.oxlintrc.json`, `turbo.json`, vitest files, `AGENTS.md` with its `CLAUDE.md`. Namespace `itemApprove` in `I18N_NAMESPACE`, both locales and `apps/web/src/i18n/messages.ts`.
- [ ] Test first (`lib`): the state of the button, from plain inputs, one case for each row of the table in `design.md` (also a moved head whose answer is merged or `ITEM_NOT_KNOWN`), and the read and the newest commit; the address of the comparison.
- [ ] Test first (`api`): the mutation: one request for two calls in the same tick, sent while offline, no retry; after a success the card is out of every stored queue, a request that was running does not bring it back, and the next card is noted; after a refusal the item is asked for again.
- [ ] Test first (`ui`): button, running, notice of the moved head alone, with the label `SET` and with `NOT_KNOWN`, each other refusal and label state, all with their texts in both languages, "Try again", waiting for GitHub, also with a moved head. Then the component.
- [ ] Test first (`ui`): `ApprovedMessage` has the role `status` and names repository, number and short commit in both languages, a hidden character in the name as its code. Then the component.
- [ ] Stories (`Features/…`, both themes, phone and wide): running, success as `ApprovedMessage`, moved head, moved head with the label not known, refused with "Try again", not known, waiting for GitHub; and the longest Ukrainian message at 412 × 915 px with its `play` function. Storybook needs the package, `use-intl`, the query client, the aliases for `@docket/core` and `@docket/config` as in `apps/web/vite.config.ts`, and the messages; a package may not import an app, so its configuration reads them from disk and `turbo.json` names them as inputs of `test`.

Screens (`packages/surfaces`, `packages/entities`, `apps/web`)

- [ ] Test first: the title of a `WaitingCard` and the `h1` of `WaitingHeading` can take the focus through a `ref`. Then `item-link-props.ts`, `WaitingCard.tsx`, `Typography.tsx`, `WaitingHeading.tsx` and `apps/web/src/navigation/ItemLink.tsx` as in `design.md`, "Focus in the queue".
- [ ] Test first (`ItemScreen.test.tsx`): the panel on the page that needs approval and on no other one; the page with two columns only when it has a panel; the head that moves by a refresh, through each step of the scenario; a moved head and then the merged pull request without a review, and then `ITEM_NOT_KNOWN`: no button and no notice; the page opened again during an approval; another item starts new. Then `ItemScreen` with the panel and a callback for the success.
- [ ] Test first (`QueueScreen.test.tsx`): `ApprovedMessage` below the heading; the focus on the next card (also when a loaded queue cannot be loaded again), on the first one, and on the heading (last card, only card, never loaded and no answer); once only, also in `StrictMode` and after a refresh. Then the queue.
- [ ] The routes: open the queue after a success, hand the message over for one opening, start at the top.

Browser (`apps/e2e`)

- [ ] A fixture that gives a test its own API process on the port `4300 + parallelIndex`, forwards `/api` of its page there with the `Origin` of the page, and ends it, also when the test fails (`design.md`, "e2e with an approval"). The other specs keep the shared API.
- [ ] `approve.spec.ts`: approve #229 from the scrolled queue with the mouse; the same with the keyboard only; opened by its address; then "back" and the message. With answers made in the test: `HEAD_MOVED`, and a failure followed by "Try again".
- [ ] `item.spec.ts`: at 1440 px the panel stays in view at the end of #229; at 412 px the last text is above the bar.
- [ ] `item-look.spec.ts`: the eight pictures `item-*` change; delete them, let the run write them and look at each. No other picture changes. Run each changed spec by itself.
- [ ] Visual QA (`docs/ai/knowledge/visual-qa.md`) in both themes, both languages, at 1440 and 412 px, next to `approve.html` and `states.html`: the button at rest, with the focus and running, the moved head, a failure, not known, waiting for GitHub, and the queue with the message. axe and the sideways scroll on each. Hand the differences over for the PR body; known ones: no comment field, the link to GitHub instead of "Show what changed", no name of the label.

Documents and proof

- [ ] Update what is no longer true: root `AGENTS.md` (no screen has a button, the map gets `packages/features`), `docs/architecture.md` ("Packages": `backend-api` and its limits; "API": no screen uses the approval), `docs/ai/knowledge/testing.md` (`packages/features`, stories with messages), `apps/storybook/AGENTS.md`, `apps/e2e/AGENTS.md` (the API of one test and its ports), `packages/surfaces/AGENTS.md`, `packages/shared/ui/AGENTS.md`, `packages/entities/AGENTS.md` if a helper for the stored queue goes there, `docs/design/README.md` (the first version links to the difference on GitHub instead of "Show what changed"). Name them in the `Knowledge delta:` line of the PR body.
- [ ] Archive (`docs/sdd/spec.md` §9.3): apply the deltas to `decisions` and `design-system`. In the purpose of `decisions` replace "through the API; no screen offers it yet" with the page that offers it; in the one of `item` replace "It only reads." with a pointer to `decisions`. Then move this folder to `docs/changes/archive/<YYYY-MM-DD>-owner-approves-from-the-page/`.
- [ ] Gates: `pnpm turbo run test --filter=@docket/features --filter=@docket/storybook --force`; `pnpm lint:arch` with `packages/lint-config/architecture-limits.json` unchanged; then `pnpm gates` green on the last commit; hand its last line over for the PR body.
