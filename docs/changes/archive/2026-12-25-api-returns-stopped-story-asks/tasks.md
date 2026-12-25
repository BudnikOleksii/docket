# Tasks

Story: #29

The shape of the answer and the place of each rule are in `design.md`. No recorded file changes, no migration, no new request to GitHub.

The text of an issue (`apps/api/src/modules/github/`, a risky path)

- [x] Test first (`fixture-github-gateway.spec.ts`): the open issue #230 has its `body`. Then the optional `body` in `issueSchema`, `prepareOpenIssue` and the types of `github-gateway.ts` and `queue-input.types.ts`. Missing and `null` both give `null`.
- [x] Test first (`fixture-github-gateway.spec.ts`): the fixture gateway has the branch prefix of the day of the recording, so #231 belongs to #230 (`design.md`).
- [x] Test first (`test/integration/live-item.integration.spec.ts`; `LocalIssue` of `test/helpers/local-github.ts` gets a `body`): an issue stored without its text keeps the repository readable while GitHub fails, and its deviation has no text. When GitHub answers again, the page of the list without texts is asked for without its ETag, the text is there, and the number of requests is the usual one. The next reading sends the ETag again.

Rules (`apps/api/src/modules/queue/`)

- [x] Test first (`requirement-list.spec.ts`): the requirements of a text with their ids, and the hash of one: nested lines, a code block, a ticked box, CRLF, a section that ends, no text.
- [x] Test first (`test/contract/requirements.contract.spec.ts`): ids and texts are those of `parseStoryItemList` in `scripts/afk/requirements.mjs`, for the recorded #230 and for a list with nested lines and a code block; the hash is the `of` of `buildDeviationMarker`.
- [x] Test first (`agent-comments.spec.ts`): the open deviations with id, text and reason: reworded, moved to another place in the list, a marker without `of`, two for one id, one before the owner's last comment, one by a stranger. `getOpenDeviationIdList` is made from the same list, and the tests of the queue stay green unchanged.
- [x] Test first (`agent-comments.spec.ts`): the last report as a whole with its time and address, and `getReportSentence` made from it; the last comment of an agent before a time. A stranger, an owner's comment and a released claim never count where they do not count today.
- [x] Add `OpenIssue: 'OPEN_ISSUE'` to `ITEM_STATE` of `@docket/config`. Test first (`queue.service.spec.ts`): `fetchItem` (today `fetchPullRequest`) gives an open issue with its reason, `waitingSince`, deviations, comment and pull request; one that does not wait; one without a pull request; and nothing for an unknown number.
- [x] Test first (`queue.service.spec.ts`), an issue and a pull request with `needs input`: the last comment of an agent before the label, not the one after it; for the pull request its own comment, also when the story has a newer one, then the one of the story, then none. A pull request with `needs human`: the report from the pull request and the one from the story, the newer one wins, each with the address of its own page.

The answer (`apps/api/src/modules/item/`)

- [x] Test first (`item.service.spec.ts`), the DTOs and `ItemService`: an open issue with everything and one with nothing; `agentComment` in the answer for an open pull request; a merged one is unchanged.
- [x] Test first (`test/integration/item.integration.spec.ts`), on the recorded files: #230 as in the delta, with the reason and the ids of its card in `/api/queue`; #229 and #231 have no comment; 230 leaves the list of unknown items.
- [x] Test first (`test/integration/live-item.integration.spec.ts`): an issue is 404 after it was closed.
- [x] Update the description of the 404 in `item.controller.ts`.

Contract and browser

- [x] `pnpm generate:client`; commit the result. Add the new form to `ItemAnswer` in `packages/shared/core/src/ports/backend-api.ts`, and `agentComment: null` and an open issue to `packages/surfaces/test/prepare-item.ts`.
- [x] Test first (`packages/surfaces/src/item/ui/ItemScreen.test.tsx`): a page whose answer is an open issue says that Docket does not know it. Then the one condition in `ItemContent.tsx`. No other change in `packages/surfaces`, none in `apps/web`.

Documents and proof

- [x] Update `docs/architecture.md` (the route `GET /api/items/…`) and `apps/api/AGENTS.md` (`modules/item`, and what `test/contract/` compares). Name them in the `Knowledge delta:` line of the PR body.
- [x] Archive (`docs/sdd/spec.md` §9.3): apply the delta to `docs/specs/item/spec.md`, say in its purpose that the API also answers for an open issue, which has no page yet, then move this folder to `docs/changes/archive/<YYYY-MM-DD>-api-returns-stopped-story-asks/`.
- [x] Gates: `pnpm turbo run test --filter=@docket/api --force` and the same for `config`, `surfaces` and `adapter-backend-api`; then `pnpm gates` green on the last commit; hand its last line over for the PR body.
