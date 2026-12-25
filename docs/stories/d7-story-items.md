# The page shows what the author says and nobody checked

Blocked by D6 (put the issue numbers here)

## What

The review of a story lists each requirement with its status and its proof. This story shows them on the page of an open pull request and makes a claim look different from a proof. A deviation comes first, because the owner has to decide on it.

## Scope

In: the items of the latest review in the answer of `GET /api/items/…`, the component `ItemList`, the link from the cards "Deviation to accept" and "Agent stopped" of a pull request, the living spec `item`.

Out: merged pull requests, issues, accepting a deviation.

## Behaviour

1. The page lists the items of the latest review of the head commit: id, text, status in words, the note, and the proofs.
2. **A claim is not a proof.** An item whose only proof is `REPORT` has the word "Claim" and a dashed outline. A proof with a path and a line links to that line on GitHub at the reviewed commit. `CI` and `DIFF` are named in words.
3. The order is: deviated, then partial, missing and unclear, then claims, then the rest. The rest is folded and says how many items it holds.
4. With the reason "Deviation to accept" the deviated items stand above the risky lines.
5. A pull request without a story shows no list and no empty heading. A review of an older commit is not shown as one of the head: the page says that the head is not reviewed yet.
6. A review that cannot be read shows one sentence and a link to it, never an empty list.

## Acceptance criteria

- [ ] Behaviours 1 to 6 have tests.
- [ ] On the recorded files #231 shows `A2` as deviated, then `B1`, `B2` and `B4` as unclear, then the claims `A3` and `A5`; #229 shows no list.
- [ ] A contract test builds a review with `scripts/afk` and feeds it to this list.
- [ ] Visual QA in both themes and both languages at 1440 and 412 px, compared with the mockup; differences are named in the PR body. No axe violation and no sideways scroll.
- [ ] `pnpm gates` is green in the last commit of the branch; the PR body gives its last line.
- [ ] The change folder with the spec delta is archived in the same PR (`docs/sdd/spec.md` §9.2).
- [ ] The PR body has a true `Knowledge delta:` line.

## Notes for the agents

None of them is a requirement of this story.

- Mockup: the section below the diff in `docs/design/mockups/approve.html`.
- `EVIDENCE` and the statuses are defined in `scripts/afk/story-review.mjs`. `A1` of #231 has a path and `REPORT` together, so it is not only a claim.
