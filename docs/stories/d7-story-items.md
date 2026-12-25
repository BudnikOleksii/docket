# The API returns the requirements that a review checked

Blocked by D6 (put the issue numbers here)

## What

The review of a story lists each requirement with its status and its proof. This story puts that list into the answer for an open pull request and tells a claim from a proof. No screen: the page is D7b.

## Scope

In: the items of the latest review in the answer of `GET /api/items/:owner/:repo/:number`, the generated client, the living spec `item`.

Out: everything in `apps/web` and `packages/surfaces`, merged pull requests, issues, accepting a deviation, any new request to GitHub.

## Behaviour

1. The answer holds the items of the latest review of the head commit: id, text, status, note and proofs. The proofs are the evidence and the tests of the item, in the order of the review.
2. A proof is one of four kinds: a place in a file, `CI`, `DIFF` or `REPORT`. A place has its path, its lines and the address of these lines on GitHub at the reviewed commit. Evidence of any other form is returned as its text, without an address.
3. **A claim is not a proof.** An item whose only proof is `REPORT` is marked as a claim. One with `REPORT` and another proof is not.
4. The order is: deviated, then partial, missing and unclear, then claims, then the rest. Inside each of the four the order of the review stays. The API names the group of each item, so that the page does not repeat the rule.
5. The answer tells four cases apart: the head has no review, the review belongs to no story, the review cannot be read, and there is a list. Only the last one has items. A review of an older commit counts as no review.
6. When there is a review, the answer has the address of its comment on GitHub.

## Acceptance criteria

- [ ] Behaviours 1 to 6 have tests.
- [ ] On the recorded files #231 has `A2` as deviated, then `B1`, `B2` and `B4` as unclear, then the claims `A3` and `A5`, then the other six; #229 has no list, because its review belongs to no story.
- [ ] A contract test builds a review with `scripts/afk` and reads it through this code.
- [ ] `pnpm gates` is green in the last commit of the branch; the PR body gives its last line.
- [ ] The change folder with the spec delta is archived in the same PR (`docs/sdd/spec.md` §9.2).
- [ ] The PR body has a true `Knowledge delta:` line.

## Notes for the agents

None of them is a requirement of this story.

- `apps/api/src/modules/queue/afk-review.ts` parses the items already and keeps only the ids of the deviated ones. The id of the comment is stored, so its address needs no new request.
- `EVIDENCE` and the statuses are defined in `scripts/afk/story-review.mjs`. `A1` of #231 has a path and `REPORT` together, so it is not a claim.
