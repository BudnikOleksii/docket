# Tasks

Story: #39

Component (`packages/shared/ui`, `apps/storybook`)

- [ ] Test first: `ItemList` with id, text, status, note, linked and plain proofs, a claim, an item without a proof, the same proof twice, and the language on texts of the review only (`design.md`, "Where things are").
- [ ] Its story in both themes; the `play` function checks the dashed outline of the claim only, and that long texts and paths wrap at 380 px.

Card (`packages/entities`)

- [ ] Test first: the function that tells a pull request from an issue by the address, then `WaitingCard` for each case of "Where a card leads". The existing cases with a deviation use the address of an issue today; give them one of a pull request.

Page (`packages/surfaces/src/item/`, every text in `en` and `uk` together)

- [ ] Test first: the status in words and the proofs in both languages, with `REPORT` next to another proof and a proof of an unknown form; a claim; an unclear claim.
- [ ] Test first: the visible items in the order of the answer, the folded rest with its number and plurals, only a rest, no rest, heading and link to the review.
- [ ] Test first: the place of the list with "deviation to accept" (also a deviated criterion, and only deviated items) and with another reason.
- [ ] Test first: no story, no item, no review of the head, and a review that cannot be read, below and above the risky lines.
- [ ] Test first: a cut text, and HTML in text, note and proof, on the Ukrainian page.

Browser (`apps/e2e`)

- [ ] `item.spec.ts`: #231 shows `A2`, `B1`, `B2`, `B4`, `A3`, `A5`, then six folded items that open, the link to the review, and `B3` with a link to its lines; #229 shows no list. Run the spec by itself.
- [ ] `item-look.spec.ts`: #231 in both themes, both languages, 1440 and 412 px: a baseline of the window at the top, then axe and the sideways scroll with the folded items open. Look at each of the eight new files. The baselines of #229 and of the queue do not change.
- [ ] Visual QA as `docs/ai/knowledge/visual-qa.md` says, in both themes, both languages and at 1440 and 412 px, next to `approve.html`: #231 closed and open, keyboard focus on the links and the fold, and with mocked answers "deviation to accept" with risky lines, named and unknown proofs, and a review that cannot be read. Hand the differences over for the PR body.

Documents and proof

- [ ] Update what is no longer true: root `AGENTS.md` (what the page shows), `packages/shared/ui/AGENTS.md`, `packages/entities/AGENTS.md`, `packages/surfaces/AGENTS.md`, `apps/e2e/AGENTS.md` (two pictures of an item page). Name them in the `Knowledge delta:` line of the PR body.
- [ ] Archive (`docs/sdd/spec.md` §9.3): apply the deltas to `item`, `queue` and `design-system`, then move this folder to `docs/changes/archive/<YYYY-MM-DD>-the-page-shows-what-the/`.
- [ ] Gates: `pnpm turbo run test --filter=@docket/ui --force` and the same for `entities`, `surfaces` and `storybook`; `pnpm lint:arch` with `packages/lint-config/architecture-limits.json` unchanged; `pnpm i18n:parity`; then `pnpm gates` green on the last commit; hand its last line over for the PR body.
