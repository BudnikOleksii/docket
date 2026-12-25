# Design

The API stays as it is: `storyReview` of `ItemResponseDto` has everything the page needs.

## Where things are

| Piece | Place |
|---|---|
| `ItemList` | `packages/shared/ui/src/item-list/`, as `docs/design/README.md` names it. It gets finished words and tones, and the language of the review as DiffFile gets it (`language`); it knows no code of the API |
| codes to words, tones and proofs; the parts of the list; the sentence for an unreadable review | `packages/surfaces/src/item/ui/`, namespace `itemPage` |
| where a card leads | `packages/entities/src/item/`, used by `WaitingCard` |

`ItemList` renders the items only. Heading, link to the review and the `Disclosure` with the rest belong to the surface.

An item of `ItemList` has either a claim label or proofs, so the type excludes both together. A proof is a text, an address or none, and whether the text comes from the review (then it gets the language) or from the messages. The same proof can stand twice in one item, as evidence and as test, so its text alone is no React key.

## Status and claim

- Tones of the badge: `done` good; `partial` and `missing` bad; `unclear` and `deviated` waiting; `not-a-requirement` neutral.
- **A `done` claim has the neutral tone.** Green next to "Claim" would look like the proof that is missing.
- The page takes `isClaim` and `group` from the answer and computes neither again. A claim has only `REPORT` as proof, so "Claim" stands in place of it.

## Placement

`ItemContent` renders: head, first part, `RiskyLines`, second part. "Deviation to accept" is `reason.code`, not the presence of a deviated item: with another reason a deviated criterion heads the list below. The upper part takes the whole group `DEVIATED`, also criteria, which the ids in the reason leave out. Both parts are the same component with a heading and a list, and each has the link to the review.

The page stays one column; the headings are `h2`, as those of the risky files.

## Where a card leads

`WaitingItemDto` does not say whether an item is an issue, and the API is out of scope. "Agent stopped" exists for both, and an issue has no page in Docket. The address of GitHub tells them apart: `/pull/<number>` against `/issues/<number>` at its end. One pure, tested function reads it.

## Differences from the mockup, for the PR body

The mockup shows only claims, under "Said by the author, checked by nobody", numbered 1 and 2. The page shows all items of the review under "Requirements of the story", with their ids, statuses, notes and proofs, and folds the rest. Backticks stay as they are. There is no second column and no section "The rest of the pull request".
