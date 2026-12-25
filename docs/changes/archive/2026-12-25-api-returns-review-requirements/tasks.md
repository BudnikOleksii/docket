# Tasks

Story: #27

The shape of the answer and the place of each rule are in `design.md`. No file of `apps/api/src/modules/github/` and no recorded file changes.

Reading the review (`apps/api/src/modules/queue/`, codes in `packages/shared/config/src/item/`)

- [x] Move `REVIEW_ITEM_STATUS` from `afk-review.ts` to `@docket/config` with its values unchanged; the contract test with `scripts/afk` stays green.
- [x] Test first (`afk-review.spec.ts`): `parseReview` also gives the story of the marker and the items of readable data. `deviatedItemIdList` and the reasons of the queue do not change.
- [x] Test first: `getLatestReview` also gives the id of the comment, then a new pure function `getStoryReview` gives the state, the address of the comment and the items: no review, only one of an older commit, no story, broken data, unknown verdict, a list. A stranger's comment is no review.
- [x] Test first (`queue.service.spec.ts`): `fetchPullRequest` gives `storyReview` next to `headReview`, which stays as it is.

The answer (`apps/api/src/modules/item/`)

- [x] Test first: a proof from its text: one line, a range, `CI`, `DIFF`, `REPORT`, any other form, a path with characters to encode, a Markdown file (`design.md`, "Address of a place"). `getFileUrl` and the proof build the address of a file with one shared function.
- [x] Test first: the claim, the group and the order of the items, each scenario of "A claim is not a proof" and "Order of the items".
- [x] Test first: the DTOs and `ItemService` (`item.service.spec.ts`): `storyReview` with items, and without.
- [x] Test first (`test/integration/item.integration.spec.ts`), on the recorded files: #231 with its 12 items in order, their groups and claims, the address of its comment and of a place; #229 with `NO_STORY`, the address of its comment and no items.
- [x] Test first (`test/contract/afk-review.contract.spec.ts`): a review built by `scripts/afk`, with a deviated item, an unclear one, a claim, one with a place and `REPORT`, and one with a place, a test and `DIFF`, goes through `getStoryReview` and the functions of `modules/item` and comes out in the right order, with the right groups and proofs. The kinds without a place are exactly the values of `EVIDENCE` in `scripts/afk/story-review.mjs`.
- [x] `pnpm generate:client`; commit the result. `pnpm type-check` then needs the new field in `packages/surfaces/test/prepare-item.ts`: add it there, and change nothing else in `packages/surfaces`, nothing in `apps/web`.

Documents and proof

- [x] Update `docs/architecture.md` (the route `GET /api/items/…`) and `apps/api/AGENTS.md` (`modules/item`, and what `test/contract/` compares). Name them in the `Knowledge delta:` line of the PR body.
- [x] Archive (`docs/sdd/spec.md` §9.3): apply the delta to `docs/specs/item/spec.md`, add "what that review says about each requirement of the story" to its purpose, then move this folder to `docs/changes/archive/<YYYY-MM-DD>-api-returns-review-requirements/`.
- [x] Gates: `pnpm turbo run test --filter=@docket/api --force` and the same for `config`, `surfaces` and `adapter-backend-api`; then `pnpm gates` green on the last commit; hand its last line over for the PR body.
