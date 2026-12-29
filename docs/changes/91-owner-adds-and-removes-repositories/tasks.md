# Tasks

Story: #91

The decisions that are not obvious are in `design.md`; the texts are in the deltas. Every message lands in `en` and `uk` together. The API does not change. No agent starts the live mode or adds a real repository: what the recorded data cannot show is tested with answers made by hand.

Port and adapter

- [ ] Test first (`create-backend-api.test.ts`): `addRepository({ owner, name })` sends `POST /api/repositories` with `owner/name` and the header of a writing request; it returns the entry or a refusal (each code), and rejects for 400, 403, 500, an answer without a repository and none within the limit of a decision. Then `BackendApi` in `@docket/core` and the adapter.
- [ ] Test first: `removeRepository({ owner, name })` sends `DELETE` with an empty object as its body; 204 is a success, a refusal is returned, everything else and no answer within 10 seconds rejects. Then the port and the adapter.

Design system

- [ ] Test first (`TextInput.test.tsx`): a note that is an element is the description of the field. Then `note` as `ReactNode`.
- [ ] Test first (`Button.test.tsx`): `getButtonClassName` gives a link of a caller the classes of `Button`. Then the function, used by `Button`. A story checks the height of such a link at 1024 and 1023 px.

Entities

- [ ] Test first (`prepare-item-query.test.ts`): `prepareRepositoryItemFilters({ owner, repo })` finds the stored items of this repository in any letter case, and none of `owner/demo-2` or of another owner. Then the filter.

Feature `repository-manage` (`packages/features`)

- [ ] Namespace `repositoryManage`: `I18N_NAMESPACE`, both locales, `apps/web/src/i18n/messages.ts`, the `render-*` helpers of features and surfaces.
- [ ] Test first (`lib`): the state of the form and the reason at the field from the text, the last attempt and the list, for each row of the table, also for a typed address; when an attempt is contradicted by the list.
- [ ] Test first (`api`): the adding: one request at a time; the stored list, the queue and the items after a success, also with an older request still running, with no page open, and with the entry in the list already (it is there once); after a failure the list is asked for again, also with no page open, and while it does not have the repository the queue and the items stay.
- [ ] Test first (`api`): the removal, with the same cases; other repositories and their items stay; another letter case.
- [ ] Test first (`api`, `settleAttempts`): a not known adding that the list has, and a failed removal that the list does not have, reset the queue and the stored items of this repository once and leave the cache; with the first list after the failure and no page open, and with a later answer while the page is open; an older attempt behind a newer one; other repositories and their items stay. Then the function, the call after a failure and the hook.
- [ ] Test first (`ui`): the field with its button, every scenario of "Add a repository on the page" and "Why a repository was not added", in both languages.
- [ ] Test first (`ui`): the button of an entry, the dialog and the alert, every scenario of "Remove a repository on the page" and "A removal that fails", in both languages.
- [ ] Stories of the feature with the real messages, in both themes at 1440 and 412 px: the field at rest, while Docket reads, with the longest reason; the dialog; the alert of an entry. `play` checks 44 px high controls at 412 px and no sideways scroll; axe runs on each.

Screens

- [ ] Test first (`SettingsScreen.test.tsx`): the field below the list and below an empty one, the button of each entry, the focus on the heading after a removal, no field before the first answer, coming back during an adding and during a removal. Then `SettingsScreen`, `RepositorySection` and `RepositoryEntry`. Existing tests that compare the whole text of an entry get the word of the button and stay as strict.
- [ ] Test first: with recorded data both sentences, no field and no button; with data of GitHub neither sentence. Then the page.
- [ ] Test first (`QueueScreen.test.tsx`): every scenario of "Queue without a repository", also after a failed refresh. Then the state in the slice `queue`. The test "claim no check and no age without a repository" expects "Nothing was merged" today and changes with it.
- [ ] Test first, both screens on one cache (as `open-marks.tsx` does): the queue after an adding and after a removal, and the page of an item of the removed repository; the same after an adding and a removal without an answer that the list shows to have taken place ("The queue when it was added after all", "The queue when it was removed after all").
- [ ] `apps/web`: `SettingsLink` passes on the class name of the link in the queue; the routes stay thin.

Browser (`apps/e2e`)

- [ ] `settings.spec.ts`: with recorded data both sentences in both languages, no text field and no button in the content of the page.
- [ ] `settings.spec.ts`, with answers made by `page.route`: from the queue without a repository to the settings by its link, without a new load; an adding until it is in the list; a removal with the dialog, Escape with the focus back on the button, and the focus on the heading at the end.
- [ ] The new sentence changes the 8 pictures `settings-*`. Delete them, let the run write them and look at each. No other picture may change. Run each changed spec by itself: `pnpm --filter @docket/e2e test:e2e --build src/specs/<name>.spec.ts`.
- [ ] Visual QA (`docs/ai/knowledge/visual-qa.md`) in both themes and both languages at 1440 and 412 px: the settings with recorded data; with answers made in the browser the field at rest, while Docket reads, with a reason, an empty list, the dialog, a running removal and a failed one; the queue without a repository, compared with "Nothing at all, first start" in `docs/design/mockups/states.html`. axe and the sideways scroll on each. Hand the differences over for the PR body; known ones: the settings and the dialog have no mockup, and "No repository yet" is the main heading of the page.

Documents and proof

- [ ] Update what is no longer true: root `AGENTS.md` (what the settings do, the slices of features), `docs/architecture.md` (the slice `repository-manage`; "no screen uses the other two routes yet"), `AGENTS.md` of features, surfaces, entities, ui and `apps/e2e` where they change. Name them in the `Knowledge delta:` line of the PR body.
- [ ] Archive (`docs/sdd/spec.md` §9.3): apply the deltas to `repositories`, `queue`, `item` and `design-system`; the purpose of `repositories` also says that the page adds and removes. Then move this folder to `docs/changes/archive/<YYYY-MM-DD>-owner-adds-and-removes-repositories/`.
- [ ] Gates: `pnpm turbo run test --filter=@docket/ui --filter=@docket/features --filter=@docket/surfaces --filter=@docket/adapter-backend-api --filter=@docket/storybook --force`; `pnpm lint:arch` with `packages/lint-config/architecture-limits.json` unchanged; then `pnpm gates` green on the last commit; hand its last line over for the PR body.
