# The page shows what the author says and nobody checked

Blocked by D7 (put the issue numbers here)

## What

The page of an open pull request shows the requirements that the review checked, and makes a claim look different from a proof. A deviation comes first, because the owner has to decide on it. The API returns the list since D7.

## Scope

In: the component `ItemList`, its place on the page, the link from the cards "Deviation to accept" and "Agent stopped" of a pull request, the living specs `item` and `queue`.

Out: a change of the API, merged pull requests, issues, accepting a deviation.

## Behaviour

1. The page lists the items in the order of the API: id, text, status in words, the note, and the proofs.
2. **A claim looks different from a proof.** It has the word "Claim" and a dashed outline. A place in a file is a link to its lines on GitHub. `CI` and `DIFF` are named in words. So is `REPORT` next to another proof, without the word "Claim" and the outline. A proof of any other form is shown as its plain text.
3. Deviated, partial, missing and unclear items and claims are visible. The rest is folded and says how many items it holds.
4. With the reason "Deviation to accept" the deviated items stand above the risky lines, otherwise the whole list stands below them.
5. A review without a story shows no list and no empty heading. Without a review of the head commit the page says that the head is not reviewed yet, as it does today, and shows no list.
6. A review that cannot be read shows one sentence and a link to it, never an empty list.
7. The texts are shown as the review has them, also when it cut a long one. The list has a link to the whole review on GitHub.

## Acceptance criteria

- [ ] Behaviours 1 to 7 have tests.
- [ ] On the recorded files #231 shows `A2` first, then `B1`, `B2` and `B4`, then the claims `A3` and `A5`, and six folded items; #229 shows no list.
- [ ] A test holds `REPORT` next to another proof, and a proof of an unknown form.
- [ ] Visual QA in both themes and both languages at 1440 and 412 px, compared with the mockup; differences are named in the PR body. No axe violation and no sideways scroll.
- [ ] `pnpm gates` is green in the last commit of the branch; the PR body gives its last line.
- [ ] The change folder with the spec delta is archived in the same PR (`docs/sdd/spec.md` §9.2).
- [ ] The PR body has a true `Knowledge delta:` line.

## Notes for the agents

None of them is a requirement of this story.

- Mockup: the section below the diff in `docs/design/mockups/approve.html`.
